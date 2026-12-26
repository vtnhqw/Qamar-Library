# Qalam Library

A personal, local-first catalogue and interactive Three.js room built with React, TypeScript, Vite and Cannon.js. The list of books lives in [books.json](./books.json). The book photos are in [public/covers](./public/covers). The [Qalam mark](./public/qalam.svg) is used in the header and browser tab. The room is a minimalist high-rise Kuala Lumpur condominium with IKEA-inspired white storage, pale oak furniture, fabric seating, slim lighting and nearly floor-to-ceiling corner windows. The room and furniture are modeled in code. The [surface textures and Kuala Lumpur panoramas](./public/room) are stored locally. See [image prompts](./room-textures.md) for their origin.

## Run on Windows

Use Node.js 22.12+ or Node.js 24. From PowerShell in this folder run `npm.cmd ci` on a fresh installation, then `npm.cmd run dev`. Open [Qalam Library](http://127.0.0.1:5182/). Keep using the same browser, host and port to see your saved reading statuses and favorites. For a production build run `npm.cmd run build` followed by `npm.cmd run preview`.

## Edit the home collection

Edit [books.json](./books.json). Each physical copy needs its own permanent string id, title, author and category. Add new entries inside the array, separated by commas. Here is a single-entry example.

```json
[
  {
    "id": "home-001",
    "title": "The Odyssey",
    "author": "Homer",
    "category": "Classics",
    "pages": 360,
    "status": "Unread",
    "favorite": false,
    "location": "Living room, left bookcase",
    "notes": "A gift from my family",
    "spineColor": "#25594a"
  }
]
```

- The room groups books by category in file order. Each row holds up to 11 books. Extra rows open on the next bookcase after 12 rows. The optional location is a real-world reminder in the details panel.
- For custom cover art, create a folder named `public/covers`, add your image and include a field like `"cover": "/covers/odyssey.jpg"`. Use a portrait image. Without a cover, Qalam generates one from the book metadata. Use six-digit hex colors.
- For a spine photo, set `spine` to the local image path. If the spine only occupies part of the image, use `spineCrop` with the x and y fractions of its top left, top right and bottom left corners in reading orientation. With no photo, Qalam fits the title and author to the binding.
- For a back photo, set `backCover` to its local path. If the photo includes a background, `corners` gives the top left, top right, bottom left and bottom right of the cover as x and y fractions of the image. Omit `corners` for a straight crop.
- Set `widthMm` and `heightMm` to the cover dimensions. With `pages`, the spine estimate uses 0.11 mm per paper leaf and adds 6 mm for a hardcover or 2 mm for a paperback. Use `thicknessMm` for the exact measured thickness.
- The initial status can be Unread, Reading or Read. Browser changes override these defaults for that id in local storage under `qalam.library`. The browser does not edit the JSON file. Renaming an id disconnects its saved state. Keep existing ids when editing a book. Use new ids for new books.
- This version has no server-side accounts, synchronization or backup. Clearing site storage removes local changes. Anyone with access to a hosted copy can see the collection and notes, so keep it local for personal data.

## Explore

Orbit with a drag. Zoom with the wheel, pinch or use the +/- controls under **View**. From there you can reset the camera, enter fullscreen where supported or hide the controls. Tap the eye or press Esc to bring them back.

Click a book to inspect it and drag to rotate. On a narrow screen tap the row first, then the book. Hold a finger on a book or piece of furniture for a hint. **Shelves** lets you jump to a topic and pan across its books. Use Esc to step back.

Select the armchair or **More options → Currently reading** to see books in progress. If the list is empty, choose a suggested title to start. Open a book, choose **Reading** and enter the current page. Press Enter or leave the field to save. The bookmark button toggles a saved page. Select a numbered bookmark to jump back to it. Marking a book Unread resets the current page and keeps the bookmarks. These changes are stored in this browser alongside your favorites.

Use **More options → Room sounds** to choose Rain or Fireplace and adjust the volume. Both sounds run locally and start off on every visit.

Qalam follows your device appearance by default. The sun or moon button and the lamps switch the room and the view of Kuala Lumpur between golden hour and night until the next device theme change or reload. In Walk, look left to see the city through the corner windows. Enable reduced motion on your device to skip camera moves and interface transitions.

Click the iMac to approach the screen. Switch between **Full catalogue** and **iMac view** to keep your search and filters. On small displays, open **More options** for iMac view and use the sliders beside search to show filters. Ctrl+K (Cmd+K on Mac) searches from the room or focuses the catalogue field. After **Find on shelf**, choose **Catalogue** to return to your results.

In Walk, drag to look and use WASD or the direction pad. Turn around and click or tap the pale oak door on the back wall opposite the bookshelves. You can walk onto the landing and back, then tap the doorway from inside the library to close it. Try the lamps, computer, chair, coffee table and wastebasket. In Paper Toss, drag upward and release. Start with a vertical drag about a third of the height of the room. Book Hunt gives you a title to find.

## Check the app

With Google Chrome installed, run `npm.cmd test` to build the app and run a Playwright check in a temporary browser profile. It checks the logo, device appearance changes, shelf navigation, local cover paths, the iMac display, filters, catalogue navigation, a successful throw, favorites and reading status after reload, and phone-size navigation.

## Files

- `main.tsx`, `desk.css`, `style.css` and `library.css` implement the catalogue, overlays and controls.
- `reading.tsx` handles the reading list, progress and bookmarks. `ambience.ts` creates rain and fire sounds with Web Audio.
- `library.ts` groups books and computes default book styling.
- `room.ts` models the room. `mac.ts` builds the iMac and its accessories. `occlusion.ts` calculates contact shading on the floor and tabletops from the 3D geometry. `art.ts` draws the print and cover art. `finishes.ts` handles materials and reflections. `upholstery.ts` shapes the upholstery and stitching. `skyline.ts` projects the downtown and residential panoramas across the corner windows, with separate depth for the closer rooftops. `lens.ts` adds contact shadows, highlight roll-off and glow where HDR rendering is supported.
- `engine.ts` handles camera modes, picking and animation. `toss.ts` loads the physics simulation when you throw the first paper ball.

## Edition and quotation sources

The collection uses page counts for [Atomic Habits](https://www.penguinrandomhouse.com/books/543993/atomic-habits-by-james-clear/9780735211292/), [Think Like a Monk](https://www.simonandschuster.com/books/Think-Like-a-Monk/Jay-Shetty/9781982134488), [How to Make Money in Stocks](https://bookshop.org/p/books/how-to-make-money-in-stocks-a-winning-system-in-good-times-and-bad-fourth-edition-william-j-o-neil/1e83f1db3844e32e?ean=9780071614139), [Steve Jobs](https://www.simonandschuster.com/books/Steve-Jobs/Walter-Isaacson/9781451648539) and [Tim Cook](https://www.penguin.co.uk/books/309335/tim-cook-by-kahney-leander/9780241348222). Editions may differ from your own books. The [Think Like a Monk rear photo](https://www.books2door.com/products/think-like-a-monk-the-secret-of-how-to-harness-the-power-of-positivity-and-be-happy-now) shows a paperback, while the entry uses hardcover dimensions.

The spine photographs come from [Atomic Habits](https://pangobooks.com/books/67273af0-5042-4f0a-915b-e9e5f2966049-qZCgFSDYYAW72FMqvybw6jJCl522), [Think Like a Monk](https://www.lowplexbooks.com/products/think-like-a-monk-the-secret-of-how-to-harness-the-power-of-positivity-and-be-happy-now), [How to Make Money in Stocks](https://shopee.com.my/How-to-Make-Money-in-Stocks-A-Winning-System-in-Good-Times-or-Bad-by-William-J.-O%27Neil-Finance-Business-Economics-i.66871038.25241288681), [Steve Jobs](https://www.abebooks.com/first-edition/Steve-Jobs-Biography-Isaacson-Walter-Simon/31539513697/bd) and [Tim Cook](https://store.cultofmac.com/products/signed-copy-of-em-tim-cook-the-genius-who-took-apple-to-the-next-level-em). The *Think Like a Monk* spine is from a paperback and the *Tim Cook* spine is from a hardcover. The catalogue keeps the original dimensions and ISBNs.

The silver desk setup is modeled from Apple's specifications for the [24-inch iMac (2024, four ports)](https://support.apple.com/en-us/121557), [Magic Keyboard with Touch ID](https://support.apple.com/en-us/121954) and [Magic Mouse](https://support.apple.com/en-us/121931). The devices use the same millimetre scale. Bevels, lens details, key profiles and other small features are visual estimates.

The framed quotes come from [Warren Buffett’s 1988 shareholder letter](https://www.berkshirehathaway.com/letters/1988.html), [Steve Jobs’s 2005 Stanford address](https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says) and [Benjamin Graham as quoted in Berkshire’s 2008 letter](https://www.berkshirehathaway.com/letters/2008ltr.pdf).
