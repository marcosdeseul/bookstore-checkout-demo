/**
 * Clientside helper functions
 */
function ST_addPaymentElement() {
  const key = document.getElementById('stripe-element')?.dataset.stripeKey;
  if (!key) return;

  const targetContainer = document.getElementById('stripe-element');
  if (!targetContainer?.dataset.stripeKey) return;

  const amount = Number(targetContainer.dataset.amount);
  if (!Number.isInteger(amount) || amount <= 0) return;

  const stripe = Stripe(key);
  const elements = stripe.elements({
    mode: 'payment',
    amount,
    currency: 'usd',
  })

  elements.create('payment').mount('#stripe-element')
}

$(document).ready(function() {
  var amounts = document.getElementsByClassName("amount");

  // iterate through all "amount" elements and convert from cents to dollars
  for (var i = 0; i < amounts.length; i++) {
    amount = amounts[i].getAttribute('data-amount') / 100;
    amounts[i].innerHTML = amount.toFixed(2);
  }

  ST_addPaymentElement();
})
