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

## VAT numbers

Of the 27 countries of the European Union and of Northern Ireland:

```php
use EugeneErg\AssertCountries\Attributes\VatNumber;

#[VatNumber] public string $vat,                          // of any of them, with the prefix: "DE136695976"
#[VatNumber(new A\Field('country'))] public string $vat,  // of the country in $country: "136695976" too
```

The form and the check digits are checked here, with no request to anybody, so a slip of the hand is told at once. Whether the number is in use only [VIES](https://ec.europa.eu/taxation_customs/vies/) tells: ask it before an invoice with no VAT.

Of a country outside of the Union any string passes, so one form takes buyers from everywhere.

## What is checked, and what is not

| | Checked | Not checked |
|---|---|---|
| Phone | the length and the prefix, by Google's libphonenumber | whether somebody has the number |
| Postal code | the form, in 181 countries and territories | whether the code is in use |
| VAT number | the form and the check digits | whether the number is in use |
| National numbers | the check digits, and the date of birth where there is one | whether the number was given to somebody |

A country without postal codes, or one whose codes the package does not know, takes any string: refusing a right code is worse than letting a wrong one by.

The value stays as it was sent. To keep phones in one form, format them with libphonenumber, which is installed with the package.

## National numbers

Of seven countries, as attributes and as rules:

| Country | Numbers |
|---|---|
| Brazil | `Cpf`, `Cnpj` (with the letters given since July 2026), `Cnh`, `Pis`, `NfeAccessKey` |
| Finland | `Hetu` |
| Netherlands | `Bsn` |
| Poland | `Pesel`, `Nip`, `IdCard` |
| Portugal | `Nif` |
| Russia | `Inn`, `Ogrn`, `Snils` |
| Spain | `Nif`: of a person (DNI, NIE) and of an entity |

```php
use EugeneErg\AssertCountries\Attributes\{Brazil, Spain};
use EugeneErg\AssertCountries\Attributes\Russia\Inn;
use EugeneErg\AssertCountries\Poland;
use EugeneErg\AssertCountries\Russia\Holder;

#[Brazil\Cnpj] public string $company,                 // "12.ABC.345/01DE-35"
#[Spain\Nif] public string $nif,                       // "12345678Z", "A58818501"
#[Inn(Holder::Organization)] public string $supplier,  // 10 digits; without the argument, 12 of a person too

Poland::pesel(Assert::ref('pesel'));                   // the same as a rule
```

They are strings: a number may begin with a zero. How each may be written, and what its check is based on, is in the [readme](/assert/packages/countries#other-countries).

The number of another country, if its check is described somewhere, is welcome as an [issue](https://github.com/EugeneErg/assert-countries/issues). For one project, a [custom rule](./custom-rules) is enough.
