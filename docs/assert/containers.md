# For containers

A container that puts services into the data of [`hydrate()`](./classes#building-the-object) asks two things: what a class takes, and whether what it is about to get fits, with nothing made yet.

## What a class takes

```php
foreach (Assert::parameters(Service::class) as $parameter) {
    $parameter->key;        // where hydrate() reads it
    $parameter->classes;    // [Repo::class]
    $parameter->required;   // the key must be in the data
}
```

A `Parameter` for each parameter of the constructor in order, then for each public property set after it. It is read by what `hydrate()` itself builds with, so the two cannot disagree.

| | |
|---|---|
| `name` | of the parameter or the property |
| `key` | of its value in the data: `#[From]`, `#[Keys]`, or the name |
| `classes` | the classes and interfaces the type names, each alone; empty for scalars |
| `intersections` | those it names together: `[[Countable::class, Traversable::class]]` |
| `union` | the type is of several, `null` apart: `Repo\|string` |
| `nullable` | `null` passes |
| `required` | there is no default |
| `constructor` | `false` for a property set after the constructor |

A constructor that takes any number of arguments (`...$handlers`) is a `LogicException`, as for `hydrate()`.

## Before the objects are made

A `Promise` stands in the data for an object that is not made yet:

```php
use EugeneErg\Assert\Promise;

$inspection = Assert::inspect(Service::class, [
    'repo' => new Promise(Repo::class),
    'limit' => 500,
]);

$inspection->violations;   // [Violation]: limit must be less than or equal to 100
$inspection->unchecked;    // [Unchecked]: path and code of what nobody checked
```

So a check in CI goes over a whole application without a connection to its database.

- **A promise fits** where an object of its class would: the class itself, a child, what implements the interface. Otherwise it is a [violation](./violations) as any: `repo must be of type array|Repo, Clock given`.
- **Nothing is made**: neither the promised class nor a default like `= new Clock()`. No question of [`known()`](./database#a-question-of-your-own) is asked. Callbacks and [rules of your own](./custom-rules) do run where they see no promise.
- **`violations`** are wrong whatever the objects are.
- **`unchecked`** are the rules that need what is inside a promised object (`#[A\Count(min: 1)]` on a promised collection), and the questions of `known()`. The `code` is that of the violation the rule would give; `attributes` stands for the rules of the promised class itself, when it has any on its public properties. `label()` writes the path as messages do.

Only `inspect()` knows promises. Any other check takes one for the object it is, and `hydrate()` refuses it with a `LogicException`: it is a mistake of the code, not of the data.
