import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
})

/**
 * POST /api/stripe
 * Handles:
 * - create-checkout: Start a Stripe Checkout session
 * - create-portal: Open Stripe Customer Portal
 * - webhook: Handle Stripe events
 */
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const action = searchParams.get('action')

  if (action === 'create-checkout') {
    return createCheckoutSession(req)
  }

  if (action === 'create-portal') {
    return createPortalSession(req)
  }

  // Default: webhook handler
  return handleWebhook(req)
}

async function createCheckoutSession(req: NextRequest) {
  try {
    const { priceId, userId, email, plan } = await req.json()

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [
        {
          price: process.env[priceId] || priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: 7, // 7-day free trial
        metadata: {
          userId,
          plan,
        },
      },
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?checkout=success&plan=${plan}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing?checkout=cancelled`,
      metadata: {
        userId,
        plan,
      },
      // Metered billing for overages
      ...(plan === 'agency' && {
        line_items: [
          {
            price: process.env.STRIPE_AGENCY_PRICE_ID,
            quantity: 1,
          },
          {
            price: process.env.STRIPE_OVERAGE_PRICE_ID, // metered price
          },
        ],
      }),
    })

    return NextResponse.json({ url: session.url, sessionId: session.id })
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json({ error: 'Failed to create checkout session' }, { status: 500 })
  }
}

async function createPortalSession(req: NextRequest) {
  try {
    const { customerId } = await req.json()

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/billing`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe portal error:', error)
    return NextResponse.json({ error: 'Failed to create portal session' }, { status: 500 })
  }
}

async function handleWebhook(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription
        const { userId, plan } = subscription.metadata

        // Update user in database
        // await db.update(users)
        //   .set({ plan, stripeSubscriptionId: subscription.id, stripeCustomerId: subscription.customer as string })
        //   .where(eq(users.id, userId))

        console.log(`✅ Subscription ${event.type} for user ${userId}: ${plan}`)
        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription
        const { userId } = subscription.metadata

        // Downgrade user to free tier
        // await db.update(users)
        //   .set({ plan: 'free', stripeSubscriptionId: null })
        //   .where(eq(users.id, userId))

        console.log(`❌ Subscription cancelled for user ${userId}`)
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice
        // Reset monthly credits
        // await db.update(users)
        //   .set({ creditsUsed: 0 })
        //   .where(eq(users.stripeCustomerId, invoice.customer as string))

        console.log(`💰 Payment succeeded for customer ${invoice.customer}`)
        break
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice
        // Handle failed payment — notify user
        console.log(`❌ Payment failed for customer ${invoice.customer}`)
        break
      }

      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Session
        console.log(`🎉 Checkout completed: ${session.id}`)
        break
      }

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook handler error:', error)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }
}
