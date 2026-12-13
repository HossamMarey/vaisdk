# The Mascot's contract

What a Rive artist needs to build the **Mascot**'s `.riv` file. The app sets the inputs below and nothing else, so a file that follows this works without a change in code. Until it exists, a placeholder runs on the same inputs.

## The character

A small hoopoe (هدهد, the bird that brings sure news) carrying an arrow (سهم, "Sahm", the app's name).

Sahm is a chat app in Arabic and English. The **composer** is the box at the bottom of the screen where a person types. They send a **Message**, and an **Answer** appears a piece at a time, sometimes after a web search. Together these are the **Conversation**.

The Mascot sits on the composer's top edge, at its end: on the right in English and on the left in Arabic. It is about 56px there. While the Conversation is still empty it is the **hero**: large, in the middle of the screen, above a greeting.

It notices only what's listed under Inputs. It never gets the words a person types.

## The file

| Thing | Value |
| --- | --- |
| Artboard | `Mascot`, square, transparent |
| State machine | `Mascot` |
| Inputs | Rive's Boolean, Number and Trigger inputs, named exactly as below |

- One file for every language, size and theme. No text or letters in the art.
- Vector only: no raster images, embedded fonts or audio. No Rive events or scripts are read.
- Legible at 56px, and still good large.
- It has to read on light and dark backgrounds: the page is `#fcfdff` or `#0a0e12`, the composer `#ffffff` or `#12161b`. Colours are otherwise yours to agree with the owner. Keep the brand's cobalt (`#0062bf`, or `#3e9eef` on dark) to small accents, since it marks the Send button. [`DESIGN.md`](../DESIGN.md) is the source of these values.
- **The first frame is the still pose.** For people who ask their device for less motion, the app shows that frame and never plays the state machine. It must be complete and calm: eyes open, nothing mid-movement.

## Inputs

The app sets every input before the state machine first plays, then each one as it changes. So the first state must follow the inputs as they are: with `isHero` true it appears as the hero, without flying there. **Starts** is the default to give the input in the editor.

### Booleans

| Input | True while | Starts |
| --- | --- | --- |
| `isFocused` | The person is in the composer (the box or one of its buttons). | `false` |
| `isEmpty` | The composer holds nothing to send. Spaces alone count as nothing. | `true` |
| `isTyping` | The person edited the draft within the last second. | `false` |
| `isSearching` | A web search is under way, before its sources arrive. `isStreaming` is also true then. | `false` |
| `isStreaming` | An Answer is on its way, from the send until it ends. | `false` |
| `hasError` | The latest Answer failed. Stays true until another one starts, or the Conversation is cleared. | `false` |
| `isStopped` | The person stopped the latest Answer. Stays true in the same way. | `false` |
| `isHero` | The Conversation is empty. | `false` |

### Numbers

| Input | Range | Meaning | Starts |
| --- | --- | --- | --- |
| `typingPace` | 0 to 1 | How fast the person is typing, over the last 1.5 seconds. 0 is not typing, about 0.5 is 4 characters a second, 1 is 8 or more. Drops to 0 one second after the last edit. | `0` |
| `direction` | 0 or 1 | Which way the line being typed reads. `0`: left to right, as English. `1`: right to left, as Arabic. An empty line follows the app's language. | `0` |
| `caretX` | 0 to 1 | Where the text cursor is across the composer's box: 0 is the screen's left edge of the box, 1 its right, in both languages. It keeps its last value, and is 0.5 until first measured. | `0.5` |

### Triggers

| Input | Fires when |
| --- | --- |
| `send` | The person sends a Message, including one that waits in line behind an Answer. |
| `flip` | The person switches the app's language, so the Mascot moves to the composer's other end. |

## Reactions

| When | The Mascot |
| --- | --- |
| Nothing is happening (`isFocused` false) | Idles: breathes and blinks. After about a minute, falls asleep. |
| `isFocused` turns true | Wakes and looks at the composer. |
| `isTyping` | Follows the cursor with its eyes (`caretX`), livelier as `typingPace` rises. |
| `direction` | Turns its head the way the line starts: to the screen's **right for Arabic** (`1`), **left for English** (`0`). From its place at the composer's end, that is toward the text. It turns when the value changes. |
| The person pauses with a draft (`isFocused`, not `isEmpty`, not `isTyping`) | Looks thoughtful. |
| `send` | Shoots its arrow, upward, toward the Conversation. It has its arrow again by the end. |
| `isSearching` | Looks around. When it turns false, the sources have arrived: it settles. |
| `isStreaming` | Reads, and nods. |
| `hasError` or `isStopped` | Looks a little sad. Never alarmed or crying. |
| `flip` | Takes off, flies and lands. Draw the flight facing the viewer: the app moves the artboard across, and no input says which way. |
| `isHero` turns false (the first send) | Flies down and perches. The app moves and shrinks the artboard; the art plays the flight and the landing. `send` fires just before, so the shot and the flight should be able to play together. |
| `isHero` turns true (a new Conversation) | Takes off and settles as the hero again. |

### When several are true

The body shows the first of these that applies:

1. `isSearching`: looking around
2. `isStreaming`: reading
3. `isTyping`: attentive
4. `isFocused` and not `isEmpty`: thoughtful
5. `hasError` or `isStopped`: a little sad
6. `isFocused`: awake
7. otherwise: idle, then asleep

The eyes and head follow `caretX` and `direction` through all of them, so keep them on their own layer. Put `send` and `flip` on another, so that they play over whatever the body is doing and then hand back.

## Motion

Calm, not cartoonish. Loops are small enough to sit beside text someone is reading.

| Kind | Length |
| --- | --- |
| Small changes: a blink, an eye or head turn | about 150ms |
| A reaction coming in: waking, turning sad, shooting | 250 to 400ms |
| The flight down from hero, and the language flight | up to about 900ms |

## What the app does, so the art doesn't

- Places, sizes and moves the artboard, including across and down the screen.
- Hides it when the composer shrinks to one line on a phone, and when the person turns the Mascot off in the settings.
- Hides it from screen readers.
- Holds the still pose under reduced motion.

## Checking the file

In the Rive editor, set each input by hand and check that:

- every reaction above happens, and returns to idle once its inputs go back to their starting values;
- `typingPace` and `caretX` look right at 0, 0.5 and 1;
- `send` and `flip` work while asleep, reading and hero;
- starting with `isHero` true shows the hero with no flight;
- the first frame is the still pose.

## For developers

Until the art arrives, nothing of the Mascot is shown: `IS_MASCOT_ART_READY` in `@/modules/mascot` is `false`, and the `.riv` swap turns it on. To see the stand-in meanwhile, start the app with `SHOW_PLACEHOLDER_MASCOT=1`.

The inputs come from `@/modules/mascot`: `createMascotSignals().read()` for the values and `subscribe` for each change and trigger. The names match, except that `direction` is `"ltr"` or `"rtl"` in code, set as `0` or `1`.

A renderer is a `MascotRenderer`: a component given `signals` and `isStill`, which fills the box it's in. It feeds its drawing with `connectMascotInputs(signals, { set, fire })`, which sets every input under the names and types above, then each change and trigger, and returns what ends it. With Rive, call it once the file has loaded, before the state machine first plays, and don't play while `isStill`. The `Mascot` component picks the renderer and does the app's part, listed above, so a new renderer changes that one line.
