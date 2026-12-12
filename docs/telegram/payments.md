# Payments, stars and gifts

Amounts are `Money`: an integer in the smallest units of a currency, as Telegram passes them (`Money::of(1990, 'EUR')` is €19.90), with its `Currency`. Amounts in different currencies cannot be added or compared. Stars are `Stars::amount(250)`, TON is `Ton::nanotons()`.

```php
use EugeneErg\TelegramBotApiClient\Domain\Payment\{StarsInvoice, ProviderInvoice, LabeledPrice, Money, ShippingOption};
use EugeneErg\TelegramBotApiClient\Domain\Message\Outgoing\InvoiceMessage;

// Digital goods for Telegram Stars
$bot->send(new InvoiceMessage(StarsInvoice::create('Premium', 'A month of premium', 'premium-42', 250)), 42);
$link = $bot->createSubscriptionLink(StarsInvoice::create('Club', 'Subscription', 'club-42', 100));

// Payment through a provider
$invoice = ProviderInvoice::create($providerToken, 'T-shirt', 'Black, M', 'order-42', new LabeledPrice('T-shirt', Money::of(1990, 'EUR')))
    ->requestShippingAddress(flexiblePrice: true)
    ->withTips(Money::of(500, 'EUR'), Money::of(100, 'EUR'), Money::of(200, 'EUR'));
$bot->send(new InvoiceMessage($invoice), 42);

// Answers
$listeners
    ->listen(ShippingQueryReceived::class, fn($e) => $bot->answerShippingQuery($e->query, new ShippingOption('express', 'Courier', new LabeledPrice('Delivery', Money::of(500, 'EUR')))))
    ->listen(PreCheckoutQueryReceived::class, fn($e) => $inStock ? $bot->approveCheckout($e->query) : $bot->declineCheckout($e->query, 'Sold out'));
```

- `StarsInvoice` and `ProviderInvoice` are different types: an invoice in stars has no contact or shipping requests, tips or flexible price, because Telegram ignores them for stars.
- A forwarded copy of an `InvoiceMessage` keeps its pay button. To show a link to the bot instead, so that everyone gets an invoice of their own, use `new DeepLinkedInvoiceMessage($invoice, 'shirt-42')`; such an invoice is sent to a chat only, not through inline mode.
- An answer to a query is a pair of methods, `answer…/reject…` or `approve…/reject…`: you cannot reject without a reason or agree without shipping options.
- A payment is the `PaymentSucceeded` service event in a message; a recurring subscription is `$payment->subscription`. Refund stars with `$bot->refundStarPayment($user, $payment)`.

## The bot's stars

The bot's stars are `$bot->stars()`: `balance()`, `transactions()` (with the partner as source or receiver: `UserPartner`, `ChatPartner`, `FragmentPartner`…), and `cancelSubscription()` / `allowSubscriptionRenewal()` for users' subscriptions.

## Gifts

```php
$gifts = $bot->gifts();
$cake = $gifts->available()[0];
$gifts->send($user, $cake, 'Happy birthday!', payForUpgrade: true);
$gifts->giftPremium($user, PremiumPeriod::ThreeMonths);       // the price is fixed: 1000 stars
$page = $gifts->ofChat($channel, new GiftQuery(unique: false, sortByPrice: true));
```
