# Bookstore Checkout Demo

A three-book online bookstore built with Node.js, Express.js, and Handlebars. The checkout page embeds the Stripe Payment Element. The server creates a test-mode PaymentIntent and displays its ID and total. The current flow stops before payment confirmation.

## Build, configure, and run

The app runs directly on Node.js and uses server-rendered Handlebars templates. There’s no separate build step. I used Node.js 26 locally.

1. Install the dependencies.

   ```bash
   npm install
   ```

2. Create a `.env` file in the project root with both keys from the same Stripe test environment.

   ```dotenv
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_SECRET_KEY=sk_test_...
   ```

3. Start the application.

   ```bash
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000), select a book, and submit the checkout form. The result page shows the total and a PaymentIntent ID beginning with `pi_`.

For development, run `npm run dev` and open [http://localhost:3001](http://localhost:3001). Node restarts the server on save, and BrowserSync reloads the browser.

## Architecture and Stripe APIs

Express.js handles routing, book lookups, and server-side Stripe calls. Handlebars renders the book catalog, checkout, and result pages. The catalog contains three books stored in memory.

1. Mount the Payment Element

   `GET /checkout?item=1` looks up the book and renders its title, price, and item ID. `public/js/custom.js` initializes Stripe Elements with the payment mode, amount in cents, and currency, then calls `elements.create('payment').mount('#stripe-element')`. [Stripe.js `mount()` reference](https://docs.stripe.com/js/element/mount) / [Payment Element setup example](https://docs.stripe.com/payments/accept-a-payment-deferred?platform=web&type=payment#add-the-payment-element-to-your-checkout-page)

2. Create the PaymentIntent

   `POST /checkout` receives the item ID and looks up the price in the server-side catalog. It calls `stripe.paymentIntents.create()` with the amount in cents and the currency set to `usd`. The server sends a `303` redirect to `/success?intentId=...`, so refreshing the result page won’t submit the form again. [Create a PaymentIntent — Node.js](https://docs.stripe.com/api/payment_intents/create?lang=node)

3. Retrieve the PaymentIntent

   `GET /success` calls `stripe.paymentIntents.retrieve(intentId)` and displays the ID and total returned by Stripe. [Retrieve a PaymentIntent — Node.js](https://docs.stripe.com/api/payment_intents/retrieve?lang=node)

## Approach, documentation, and challenges

I built the integration in stages. I updated the dependencies, configured the Stripe keys, then tested the flow from rendering the Payment Element through creating and retrieving a PaymentIntent.

1. Keeping pricing under server control.

   I treated the item ID from the checkout form as untrusted input. The server checks it against the book catalog and returns `400` for an unknown item. For a valid item, it uses the catalog price to create the PaymentIntent. Editing the displayed price or adding an amount to the request cannot override the catalog price for the selected book.

2. Configuring keys for the server and browser.

   I stored both Stripe keys in environment variables and loaded them with `dotenv`. The Stripe Node.js SDK reads the secret key on the server. Express.js passes the publishable key to the Handlebars template, where `custom.js` reads it from a data attribute to initialize Stripe.js.

3. Updating older dependencies.

   I upgraded Express Handlebars and the Stripe Node.js SDK in response to dependency security warnings, then checked that the templates and checkout still worked. The Handlebars upgrade required changing the view engine registration to use the package’s `engine` export. [Express Handlebars API](https://github.com/express-handlebars/express-handlebars#api)

4. Connecting guidance across several documents.

   I spent more time on documentation than I expected because the integration spans Stripe.js in the browser and the Stripe Node.js SDK on the server. The Stripe.js reference covered how to mount the Payment Element, the API references covered intent creation and retrieval, and the testing guide provided the test card details. [Mount an Element](https://docs.stripe.com/js/element/mount) / [Create a PaymentIntent](https://docs.stripe.com/api/payment_intents/create?lang=node) / [Retrieve a PaymentIntent](https://docs.stripe.com/api/payment_intents/retrieve?lang=node) / [Stripe testing guide](https://docs.stripe.com/testing)

I filled out the checkout form with a sample email and Stripe’s test Visa and verified that submitting it created a PaymentIntent. The result page retrieves and displays the intent’s ID and total. Attaching the payment method to the intent and confirming the payment are future steps.

## How I’d extend it

- Complete payment confirmation.

  Add a submit handler that calls `elements.submit()`, requests the PaymentIntent’s client secret from the server, and calls `stripe.confirmPayment()`. Show the actual payment status on the result page, such as paid, processing, or payment failed. Confirming a test payment and displaying its status is enough for this demo. [Stripe.js `elements.submit()` reference](https://docs.stripe.com/js/elements/submit#elements_submit) / [Stripe.js `confirmPayment()` reference](https://docs.stripe.com/js/payment_intents/confirm_payment)

- Persist orders and handle retries.

  Store each order with its expected amount and PaymentIntent ID. Reuse the intent on retries and use a stable idempotency key when creating it so duplicate submissions don’t create multiple intents for the same order. [Stripe idempotent requests](https://docs.stripe.com/api/idempotent_requests)

- Automate order fulfillment with verified webhooks.

  Verify the Stripe webhook signature and use `payment_intent.succeeded` to mark the order as paid and trigger fulfillment on the server. This lets fulfillment proceed even if the customer closes the browser or the payment finishes later. Make fulfillment safe to retry, and test declines, 3D Secure, duplicate submissions, and webhook retries. [Stripe webhook signature verification](https://docs.stripe.com/events/set-up-events#signature-checking) / [Stripe payment status and fulfillment](https://docs.stripe.com/payments/payment-intents/verifying-status#webhooks)
