const express = require('express');
const path = require('path');
const { engine } = require('express-handlebars');
require('dotenv').config();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

var app = express();

// view engine setup (Handlebars)
app.engine('hbs', engine({
  defaultLayout: 'main',
  extname: '.hbs'
}));
app.set('view engine', 'hbs');
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }))
app.use(express.json({}));

const books = new Map([
  ['1', { title: 'The Art of Doing Science and Engineering', amount: 2300 }],
  ['2', { title: 'The Making of Prince of Persia: Journals 1985-1993', amount: 2500 }],
  ['3', { title: 'Working in Public: The Making and Maintenance of Open Source', amount: 2800 }],
]);

/**
 * Home route
 */
app.get('/', function(req, res) {
  res.render('index');
});

/**
 * Checkout route
 */
app.get('/checkout', function(req, res) {
  // Just hardcoding amounts here to avoid using a database
  const item = req.query.item;
  const book = books.get(item);

  res.render('checkout', {
    item: item,
    title: book?.title,
    amount: book?.amount,
    error: book ? undefined: 'No book selected',
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY
  });
});

app.post('/checkout', async function(req, res) {
  const book = books.get(req.body?.item);
  console.log("req.body: ", JSON.stringify(req.body));
  if (!book) {
    return res.status(400).json({ error: 'Choose a valid item.' });
  }

  try {
    const intent = await stripe.paymentIntents.create({
      amount: book.amount,
      currency: 'usd',
      automatic_payment_methods: { enabled: true },
    });

    console.log('PaymentIntent ID:', intent.id);
    return res.redirect(303, `/success?intentId=${encodeURIComponent(intent.id)}`);
  } catch (error) {
    console.error('PaymentIntent creation failed:', error.message);
    res.status(500).json({ error: 'Could not start the payment.' });
  }
});

/**
 * Success route
 */
app.get('/success', async function(req, res) {
  const { intentId } = req.query;
  if (typeof intentId !== 'string' || !intentId.startsWith('pi_')) {
    return res.status(400).send('A valid PaymentIntent ID is required.');
  }

  try {
    const intent = await stripe.paymentIntents.retrieve(intentId);

    res.render('success', {
      intentId: intent.id,
      total: (intent.amount / 100).toFixed(2),
    });
  } catch (error) {
    console.error('PaymentIntent lookup failed:', error.message);
    res.status(502).send('Could not load the PaymentIntent.');
  }
});

/**
 * Start server
 */
app.listen(3000, () => {
  console.log('Getting served on port 3000');
});
