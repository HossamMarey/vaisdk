# Sahm

A bilingual (Arabic and English) AI chat where an assistant's answer streams in live as rich Markdown with cited sources. It is a portfolio demo of an AI answer engine's core screen, on web and mobile.

## Conversation

**Conversation**:
An ordered list of **Messages** between the person and the assistant, shown as one thread and kept in the browser.
_Avoid_: Chat (as a noun for the data), thread, session

**Message**:
One turn in a **Conversation**, written either by the person (a user message) or by the assistant (an answer).
_Avoid_: Bubble (that is only its look)

**Answer**:
An assistant **Message**. It may hold text, **Tool calls** and **Reasoning**, in the order the model produced them.
_Avoid_: Response, completion, reply

**Queued message**:
Text the person sends while an **Answer** is still streaming, held until that **Answer** ends and then sent as a **Message**.
_Avoid_: Pending message, follow-up

**Reasoning**:
The model's visible thinking that streams before an **Answer**'s text, shown folded under "Thinking…".
_Avoid_: Chain of thought, thoughts

**Starter suggestion**:
A ready-made prompt shown in an empty **Conversation**, each written to show off one rendering feature.
_Avoid_: Example prompt, chip (that is only its look)

**Mascot**:
The small animated character that sits above the composer and reacts to the person's typing and to the **Conversation**'s state. It notices only signals such as empty or not, typing pace and direction, never what the text says.
_Avoid_: Avatar, character, assistant, bot

## AI connection

**Provider**:
The AI company whose API serves the model: OpenAI, Anthropic or Google.
_Avoid_: Vendor, backend, LLM (for the company)

**Model**:
One specific AI model offered by a **Provider**, chosen from a fixed allowlist.
_Avoid_: Engine, LLM

**Effort**:
How hard a reasoning **Model** thinks before answering: Low, Medium or High.
_Avoid_: Reasoning level, thinking budget (that is one Provider's version of it)

**API key**:
The person's own secret for a **Provider**, kept only in their browser or device and passed through on each request.
_Avoid_: Token, secret, credentials

**Live mode**:
The mode where **Answers** come from a real **Model** using the person's **API key**.
_Avoid_: Real mode, BYOK mode

**Demo mode**:
The mode where **Answers** are **Scripted answers** that stream through the same path as in **Live mode**, so the chat works with no **API key**.
_Avoid_: Mock mode, offline mode, fake mode

**Scripted answer**:
A pre-written **Answer**, including any **Tool calls** and **Sources**, replayed token by token in **Demo mode**. Each **Starter suggestion** has its own.
_Avoid_: Mock answer, fixture, canned response

**AI settings**:
The person's saved choice of **Provider**, **API key**, **Model**, **Effort** and mode (**Live mode** or **Demo mode**).
_Avoid_: Config, preferences

**Error code**:
One named reason an **Answer** failed (such as `invalid_key` or `rate_limited`), which decides the message and actions the person sees.
_Avoid_: Error type, status

## Tools and sources

**Tool call**:
One step inside an **Answer** where the assistant uses a tool (such as a web search) and waits for its result, shown as a card that moves from pending to done or error.
_Avoid_: Function call, action

**Source**:
One web page a **Tool call** found, with its title, address and a short snippet.
_Avoid_: Reference, result, link

**Citation**:
A numbered marker such as `[2]` in an **Answer**'s text that points to one **Source**, shown as a chip. The number is the **Source**'s position in the **Answer**'s combined list of **Sources**; a marker with no matching **Source** stays plain text.
_Avoid_: Footnote, reference

## Rendering

**Block**:
One top-level piece of an **Answer**'s Markdown text: a paragraph, heading, list, code fence, math block, table or quote. When **Tool calls** split an **Answer**'s text, each stretch of text has its own **Blocks**.
_Avoid_: Chunk, segment, node

**Live block**:
The last **Block** of an **Answer** that is still streaming: the only **Block** that can still grow and the only one that gets **Repair**.
_Avoid_: Active block, current block, streaming block

**Final block**:
Any **Block** that is not the **Live block**. When the stream ends or is stopped, the **Live block** becomes final too.
_Avoid_: Complete block, done block, closed block

**Repair**:
Temporarily closing or hiding half-written Markdown syntax in a still-growing **Block** so it renders without flashes or errors.
_Avoid_: Fix-up, patching, sanitising

**LTR island**:
Content that always runs left-to-right whatever the page or **Message** direction: code, math, diagrams and charts.
_Avoid_: LTR block

## Language and direction

**UI locale**:
The language the interface is shown in, Arabic or English, which also sets the page direction.
_Avoid_: Language (on its own), lang

**Text direction**:
The direction of one **Block** of an **Answer**, or of one line of a user **Message**, the composer, a **Queued message** or **Reasoning**, taken from its first prose words, and from the **UI locale** or the text before it only until those make it clear.
_Avoid_: Message direction, message locale, message language

## Brand and structure

**Brand token**:
One named design value (a color, font style, radius, spacing step or component style) defined in `DESIGN.md`; apps use only these, never raw values.
_Avoid_: Design variable, theme value, CSS variable

**Module**:
One feature area of an app (such as chat or AI settings) that other code may use only through its **Public API**.
_Avoid_: Feature folder, package (packages are shared workspaces, not features)

**Public API**:
The single entry file of a **Module** that lists everything other code may import from it.
_Avoid_: Barrel, exports
