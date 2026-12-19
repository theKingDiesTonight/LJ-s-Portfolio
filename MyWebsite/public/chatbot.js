// Portfolio chatbot front end.
// Talks to the Netlify Function at /.netlify/functions/portfolio-chat

const toggle = document.getElementById("chatbot-toggle");
const closeBtn = document.getElementById("chatbot-close");
const windowChat = document.getElementById("chatbot-window");
const form = document.getElementById("chatbot-form");
const input = document.getElementById("chatbot-input");
const sendBtn = form.querySelector("button[type='submit']");
const messages = document.getElementById("chatbot-messages");
const suggestions = document.querySelector(".chat-suggestions");

let conversation = [];
let waiting = false;

// Opening line: one is picked at random every time the page loads or refreshes.
// "[#]" becomes a random piece number from 1 to 10.
const GREETINGS = [
    "Kamusta! Are you interested in hearing about the background and description of each pieces? Let me know!",
    "Cool and ready to take off! Hit me up with questions about his art pieces!",
    "Heya, I'm \"The House\", your personal art assistant that will tell you about my creator's greatness with his work! Ask me something about them!",
    "Welcome one and all! Come ask me about Art [#], I know a lot about it!",
    "Heyyy, you seem to be interested in his work, any questions do you wanna hit me up with?",
    "\"The House\" is in the house! What would you like to know about the gallery?",
    "I'm on the clock! What would you like to know in here?",
    "I really do suggest the 5th piece in this portfolio, ask me about it!",
    "Hope you don't mind the elephant in the room, come ask about it anyway!",
    "Ooo... I like the girl with the ribbon the best... Do ask me about it!",
    "You know, LJ once dreamed to be void creature, you should ask about it!",
    "Hiii starlight~, you seem starstruck with the gallery, interested to ask about them?",
    "Hello my dear starlight! Glad to have you back here, want to ask more?"
];

// Very rare surprise (about 1 in 33 page loads).
const RARE_GREETING = "¡Hola mi querido! ¿Sientes curioso por la galería? ¡Solo avísame amigo!";
const RARE_CHANCE = 0.03;

function pickGreeting() {
    if (Math.random() < RARE_CHANCE) return RARE_GREETING;

    const line = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
    const piece = 1 + Math.floor(Math.random() * 10);

    return line.replace("[#]", piece);
}

// Polite messages (thanks / goodbye) get a quick in-character reply from this list.
// They are answered right here, so they cost nothing and need no server call.
const THANKS_LINES = [
    "Aww, you're so welcome, starlight! Ask me anything else about the gallery, I've got plenty more!",
    "Salamat sa'yo! Happy to help. Got another piece you're curious about?",
    "Anytime! The House never gets tired of talking about my creator's work, so ask away.",
    "Ehehe, you're making me blush! Glad I could help. Want to hear about another piece?",
    "No problem at all, that's what I'm here for! Come back whenever you need another art fix.",
    "You're welcome, starlight! Don't be shy, there are ten pieces and I know every one of them.",
    "Glad you liked it! There's always more to know about the gallery, so keep the questions coming."
];
const THANKS_RARE = "¡De nada, mi querido! ¿Algo más sobre la galería?";

const BYE_LINES = [
    "Bye for now, starlight! The House will keep the lights on for you.",
    "Ingat ka! Come back anytime, I'll be right here guarding the gallery.",
    "Aww, leaving already? Thanks for visiting, and see you again soon!",
    "Take care out there! Remember, in this house, you are safe. Come back whenever you like!",
    "Until next time! Tell your friends about the gallery, I'll be waiting.",
    "Goodbye, starlight~ Thanks for stopping by LJ's gallery!",
    "See you around! The House will be here, doors always open."
];
const BYE_RARE = "¡Hasta luego, mi querido! ¡Vuelve pronto a la galería!";

const BYE_RE = /\b(bye+|goodbye|good ?night|see (you|ya)( later| around| soon)?|cya|farewell|take care|gtg|g2g|got to go|gotta go|have to go|ttyl|ingat|paalam|adios|hasta luego)\b/;
const THANKS_RE = /\b(thanks?|thank (you|u)|thx|tysm|ty|appreciate (it|that|this)|salamat|gracias|arigato)\b/;

const lastPleasantry = { thanks: -1, bye: -1 };

// Returns "thanks", "bye", or null. Only short, question-free messages count,
// so "thanks! what about Art 3?" still goes to the real assistant.
function pleasantryKind(text) {
    const t = text.toLowerCase().trim();
    if (t.length > 60 || /[?\d]/.test(t)) return null;
    if (/\b(what|who|how|when|why|where|which|tell|describe|about|show|art|piece|artist)\b/.test(t)) return null;
    if (BYE_RE.test(t)) return "bye";
    if (THANKS_RE.test(t)) return "thanks";
    return null;
}

function pleasantryReply(kind) {
    if (Math.random() < RARE_CHANCE) return kind === "bye" ? BYE_RARE : THANKS_RARE;

    const list = kind === "bye" ? BYE_LINES : THANKS_LINES;
    let i = Math.floor(Math.random() * list.length);

    // Never say the same line twice in a row.
    if (i === lastPleasantry[kind]) i = (i + 1) % list.length;
    lastPleasantry[kind] = i;

    return list[i];
}

// Replace the static fallback line from the HTML (it stays if this script fails).
const firstMessage = messages.querySelector(".bot-message");
if (firstMessage) firstMessage.textContent = pickGreeting();

toggle.addEventListener("click", () => {
    windowChat.classList.toggle("chat-hidden");
    if (!windowChat.classList.contains("chat-hidden")) {
        input.focus();
    }
});

closeBtn.addEventListener("click", () => {
    windowChat.classList.add("chat-hidden");
});

// Escape closes the chat only while the cursor is inside it.
windowChat.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        windowChat.classList.add("chat-hidden");
        toggle.focus();
    }
});

function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className = sender === "user" ? "user-message" : "bot-message";

    // textContent keeps anything typed or returned from being read as HTML.
    message.textContent = text;

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;

    return message;
}

// Shown when the server can't be reached at all (offline, page opened locally, outage).
const CONNECTION_ERRORS = [
    "Oh no, I lost my connection for a sec! Sorry about that, starlight. Could you try again?",
    "Yikes, the stars didn't line up and I couldn't reach my brain just now! Sorry for the trouble, please try again in a moment!",
    "Whoops, I tripped over a wire somewhere! Apologies for the inconvenience, give me another try?",
    "Aww, something went wrong on my end and I couldn't answer. So sorry, starlight! Try again soon?"
];

function connectionErrorLine() {
    return CONNECTION_ERRORS[Math.floor(Math.random() * CONNECTION_ERRORS.length)];
}

function setWaiting(state) {
    waiting = state;
    input.disabled = state;
    sendBtn.disabled = state;
    if (!state) input.focus();
}

async function sendMessage(text) {
    text = text.trim();
    if (!text || waiting) return;

    addMessage(text, "user");

    conversation.push({ role: "user", content: text });
    input.value = "";

    // Suggestion chips have done their job after the first question.
    if (suggestions) suggestions.remove();

    // Thanks / goodbye: answer in character right here, no AI call needed.
    const pleasantry = pleasantryKind(text);
    if (pleasantry) {
        const reply = pleasantryReply(pleasantry);
        setWaiting(true);
        setTimeout(() => {
            addMessage(reply, "bot");
            conversation.push({ role: "assistant", content: reply });
            conversation = conversation.slice(-12);
            setWaiting(false);
        }, 450);
        return;
    }

    const loading = addMessage("Thinking...", "bot");
    setWaiting(true);

    try {
        const response = await fetch("/.netlify/functions/portfolio-chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: conversation })
        });

        const data = await response.json();

        if (!response.ok) {
            // The server's error text is already written in the bot's voice.
            const friendly = new Error(data.error || "Chat request failed.");
            friendly.friendly = Boolean(data.error);
            throw friendly;
        }

        loading.textContent = data.reply;
        conversation.push({ role: "assistant", content: data.reply });

        // Keep the history short so requests stay small and cheap.
        conversation = conversation.slice(-12);
    } catch (error) {
        // Drop the unanswered question so the history stays valid.
        conversation.pop();

        loading.textContent = error.friendly ? error.message : connectionErrorLine();

        console.error(error);
    } finally {
        setWaiting(false);
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
});

document.querySelectorAll(".chat-suggestions button").forEach((button) => {
    button.addEventListener("click", () => {
        sendMessage(button.dataset.question);
    });
});
