# Changing a scenario

Dialogs live longer than a release: somebody has been asked for an address before you deploy, and answers after.

## What is stored

The name from `#[Step]` and the fields of the step, as JSON. So:

| What has changed | What to do |
|---|---|
| the class was renamed or moved | nothing |
| a new field with a default, a field is gone | nothing |
| a field has changed in another way | `UpgradeInterface` |
| the name | `#[Step('pizza.place', was: ['pizza.address'])]`; the same for a scenario and a result |
| the step is no more, and people stand on it | the step that goes on for it names it in `was` |

```php
#[Step('pizza.place', was: ['pizza.address'])]
final readonly class AskPlace implements StepInterface, UpgradeInterface
{
    public function __construct(public int $pizza, public int $centimetres)
    {
    }

    public static function upgrade(array $data): array
    {
        // 'size' was "40"
        return isset($data['size']) ? ['pizza' => $data['pizza'], 'centimetres' => (int) $data['size']] : $data;
    }

    // …
}
```

`upgrade()` is called at every reading, so it also gets the data of the present version and must leave it as it is.

## A test that remembers

`StepsPromises` keeps the look of all the steps of all versions in a file of your repository, and tries to read them by the present code:

```php
final class StepsTest extends TestCase
{
    use StepsPromises;

    protected function scenarios(): Scenarios
    {
        return new Scenarios([PizzaScenario::class]);
    }

    protected function file(): string
    {
        return __DIR__ . '/steps.json';
    }
}
```

It fails when the new code cannot read an old step. When it can, and the look has changed, run it with `DIALOGS_REMEMBER=1` and commit the file: the new look is added, the old one stays. When no dialog of an old version is left, delete its lines by hand.

## Buttons

A button means what is written on it. If a new version has put the answers in another order, an old button still gives its own; if the answer is no more, the question is asked again.
