# The studio app

The editor of [the studio](../../docs/studio.md), for one person at a computer. It is a page made with Vite and SolidJS, and it has no server.

```sh
yarn build                             # the packages, once and after a change
yarn workspace @heygrady/studio dev    # http://localhost:4350
```

It opens [`one-bass.json`](../../library/sessions/one-bass.json), the same file that `yarn studio render` records. Knobs change a copy in the page, not the file.

## Rack

One instrument, with its knobs and its keys. Mint is what a hand does, and pink is what sounds.

| Do | With |
| --- | --- |
| Play | A to ; and the row above, as on a piano. Or the keys on the screen: lower on the key is louder, and you can slide |
| Move the computer keys by an octave | Z and X. The line under the keys shows where they are |
| Start and stop the clip | Space, or the button |
| Turn a knob | Drag it up and down, or use the arrow keys. A double click puts it back |

## Tests

```sh
yarn workspace @heygrady/studio test:e2e
```

They play the built app in Playwright's Chromium and read its meter. `yarn test` does not include them. `yarn playwright install chromium` gets the browser.
