# Web performance budget

Each route has a size budget, measured on the build in `web/dist`:

- `htmlBytes`: the size of the route's HTML.
- `jsBytes`: the total size of the scripts the HTML loads.
- `cssBytes`: the total size of the stylesheets it links.

[`web/performance-budget.json`](../web/performance-budget.json) holds the
measured values per route and a `margin`. A route fails when a size exceeds its
measured value by more than the margin.

## Check

```sh
cd web
bun run build
bun run check:budget
```

Each output line shows measured/limit for the three sizes of a route. The
command exits with status 1 if any is over its limit.

## Update the budget

After an intentional change to the build, write the measured sizes:

```sh
cd web
bun run build
bun run check:budget --update
```

The command measures every route in [`site.ts`](../web/src/lib/site.ts) and
rewrites `performance-budget.json`, keeping `margin`. Review the diff and commit
it. `check:budget` fails for a route that has no entry.

## Footage

The budget does not count video. A clip has `preload="none"`, so its file loads
when its step is on screen. The build never inlines a file from
[`web/src/assets/`](../web/src/assets/) into the HTML.
