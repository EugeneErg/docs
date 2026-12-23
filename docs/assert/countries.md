# Rules of countries

Some values are right or wrong only in a country: `1010` is a postal code in Austria and is not one in Germany. These rules need data that has to be kept up to date, so they are a package of their own and Assert stays without dependencies.

```bash
composer require eugene-erg/assert-countries
```

## The country is another field

```php
use EugeneErg\Assert\Attributes as A;
use EugeneErg\AssertCountries\Attributes\{Phone, PostalCode};

final readonly class Address
{
    public function __construct(
        #[A\CountryCode] public string $country,
        #[PostalCode(new A\Field('country'))] public string $zip,
        #[Phone(new A\Field('country'))] public string $phone,
    ) {}
}

Assert::hydrate(Address::class, ['country' => 'DE', 'zip' => '1010', 'phone' => '+7 912 345-67-89']);
```

```
zip must be a postal code of country
phone must be a phone number of country
```

The country may also be fixed, `#[Phone('RU', mobile: true)]`, or left out for a phone of any country, which then needs its code: `#[Phone]`.

As rules, without a class:

```php
use EugeneErg\AssertCountries\Countries;

Countries::phone(Assert::ref('phone'), Assert::ref('country'), mobile: true);
Countries::postalCode(Assert::ref('zip'), 'DE');
```

## What is checked, and what is not

| | Checked | Not checked |
|---|---|---|
| Phone | the length and the prefix, by Google's libphonenumber | whether somebody has the number |
| Postal code | the form, in 181 countries and territories | whether the code is in use |
| ИНН, ОГРН, СНИЛС | the check digits | whether the number was given to somebody |

A country without postal codes, or one whose codes the package does not know, takes any string: refusing a right code is worse than letting a wrong one by.

The value stays as it was sent. To keep phones in one form, format them with libphonenumber, which is installed with the package.

## National numbers

Only of Russia so far:

```php
use EugeneErg\AssertCountries\Attributes\Russia\{Inn, Ogrn, Snils};
use EugeneErg\AssertCountries\Russia\Holder;

#[Inn(Holder::Organization)] public string $supplier,   // 10 digits; without the argument, 12 of a person too
#[Ogrn] public string $ogrn,
#[Snils] public string $snils,
```

They are strings: an ИНН may begin with a zero.

The number of another country, if its check is described somewhere, is welcome as an [issue](https://github.com/EugeneErg/assert-countries/issues). For one project, a [custom rule](./custom-rules) is enough.
