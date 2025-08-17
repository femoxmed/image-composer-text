# Image Text Composer

Ever needed to add text to an image but found yourself wrestling with bloated
software or limited online tools? This desktop app solves that problem. It's a
clean, fast image editor built specifically for adding customizable text
overlays to PNG images.

I built this using Next.js and HTML5 Canvas.

## What it does

The core idea is simple: upload a PNG, add text layers, customize everything,
and export. But the devil's in the details:

- **Text**: Full control over fonts (including Google Fonts and your own
  uploads), sizing, colors, opacity, alignment - the works
- **Layers**: Add as many text layers as you want, reorder them, hide them,
  group them
- **Transforms that feel natural**: Drag text around, resize with handles,
  rotate, nudge with arrow keys
- **Smart guides**: The app shows you spacing between elements
- **Auto save**: Everything autosaves to your browser, and there's a proper
  undo/redo system
- **Export that respects your image**: Final PNG maintains the original
  dimensions and quality

## Getting it running

You'll need Node.js 18 or newer. Then:

\`\`\`bash

# Get the code

git clone <your-repo-url> cd image-text-composer

# Install stuff (might take a minute)

npm install

# Fire it up

npm run dev \`\`\`

Hit up http://localhost:3000 and you're good to go.

**Having dependency issues?** The app uses React 18 to play nice with all the UI
components. If npm complains about version conflicts, nuke everything and start
fresh:

\`\`\`bash rm -rf node_modules package-lock.json npm install \`\`\`

## How it's built

I went with a pretty straightforward architecture - no over-engineering here:

\`\`\` app/ # Next.js app router stuff ├── page.tsx # Main app shell └──
layout.tsx # Fonts and global styles

components/ ├── image-composer-wrapper.tsx # Handles the restore-from-storage
logic ├── image-canvas.tsx # Where the magic happens - all the editing ├──
image-properties-panel.tsx # Shows image info └── font-upload-panel.tsx # Custom
font uploads

hooks/ ├── use-custom-fonts.ts # Font management └── use-history.ts # Undo/redo
system \`\`\`

The main component (`image-canvas.tsx`) is where everything happens. It manages
the canvas, handles all the text editing, deals with transforms, and keeps
everything in sync with localStorage.

## Tech choices (and why)

**Next.js + React 18**: Probably overkill for what's essentially a client-side
app, but it gives us great TypeScript support, optimized builds, and room to
grow. Plus the developer experience is solid.

**Native HTML5 Canvas**: I initially looked at libraries like Konva or
Fabric.js, but they felt heavy and introduced version conflicts. Rolling my own
canvas implementation gave me exactly what I needed without the baggage.

**Tailwind CSS**: Love it or hate it, it's fast for building UIs. The utility
classes keep everything consistent and the new v4 features are pretty sweet.

**localStorage for persistence**: Could've gone with IndexedDB or external
storage, but localStorage is simple and handles everything this app needs. Plus
it works offline.

**TypeScript everywhere**: Catches bugs before they happen and makes the
codebase way more maintainable.

## What's implemented

I knocked out most of the bonus features because, honestly, they make the app
way more useful:

✅ **Custom font uploads** - TTF, OTF, WOFF, WOFF2 all work  
✅ **Layer reordering** - Drag and drop or use the buttons  
✅ **Smart spacing guides** - Shows pixel distances when you're moving stuff
around  
✅ **Multi-select** - Ctrl+click to select multiple layers, transform them
together  
✅ **Autosave** - Never lose your work, everything persists across browser
sessions  
✅ **Proper undo/redo** - 20 steps with Ctrl+Z/Ctrl+Y shortcuts  
✅ **Clean export** - PNG export maintains original image quality and
dimensions  
✅ **Google Fonts** - Loaded some google fonts

Plus some extras that felt necessary:

- Image properties panel showing dimensions and file info
- Keyboard shortcuts for precise positioning
- Visual feedback for everything (loading states, save indicators, etc.)
- Decent error handling when things go wrong

## Limitations (being honest here)

**Desktop focused**: This is built for mouse and keyboard. It'll work on tablets
but won't be great.

**PNG only**: I focused on PNG because it handles transparency well. Adding JPG
support wouldn't be hard, but it's not there yet.

**No fancy text effects**: No drop shadows, outlines, or gradient text. The
focus was on solid, clean text overlays.

**Browser storage limits**: Everything saves to localStorage, which has size
limits. For normal use it's fine, but if you're uploading massive fonts or
working with huge images, you might hit walls.

**Performance with large images**: 4K+ images can get sluggish, especially with
lots of text layers. The canvas has to redraw everything on each change.
