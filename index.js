// Main bot entry point (index.js)
// Use dotenv to load environment variables from a .env file (for local testing)
require('dotenv').config(); 

const { Client, Events, GatewayIntentBits } = require('discord.js');
// Import the AI logic from the geminiService.js file
const { getGeminiResponse } = require('./geminiService');

// --- CONFIGURATION ---
// Read the Discord token securely from the environment variables (set on Railway)
const DISCORD_BOT_TOKEN = process.env.DISCORD_BOT_TOKEN;

// --- BOT INITIALIZATION ---
if (!DISCORD_BOT_TOKEN) {
    console.error("FATAL ERROR: DISCORD_BOT_TOKEN is not set in environment variables. Bot cannot start.");
    process.exit(1);
}

// Create a new Discord client instance.
const client = new Client({ 
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent, // REQUIRED for reading message content
    ] 
});

// --- DISCORD EVENT HANDLERS ---

// Confirm when the bot is ready
client.once(Events.ClientReady, c => {
    console.log(`🤖 The Bangla-Genius Bot is ready! Logged in as ${c.user.tag}`);
    console.log('Mention the bot, e.g., @BotName What is the meaning of life?');
});

// Process incoming messages
client.on(Events.MessageCreate, async (message) => {
    // 1. Ignore messages from the bot itself
    if (message.author.bot) {
        return;
    }

    // 2. Only respond if the bot is explicitly mentioned in the message
    if (!message.mentions.has(client.user.id)) {
        return;
    }

    // 3. Extract the user's query by removing the bot's mention tag
    const userQuery = message.content.replace(`<@${client.user.id}>`, '').trim();

    if (!userQuery) {
        message.reply("আপনি কিছু জিজ্ঞাসা করুন, নাহলে আমি কী উত্তর দেবো? Please ask me something! My brain needs input.");
        return;
    }

    // Indicate that the bot is thinking (typing indicator)
    message.channel.sendTyping();

    try {
        // Call the imported AI function to get the funny, bilingual response
        const responseText = await getGeminiResponse(userQuery);
        // Reply to the user with the Gemini-generated text
        message.reply(responseText);
    } catch (error) {
        console.error('Error during message processing:', error);
        // Provide a graceful fallback error message
        message.reply("অসুবিধা হচ্ছে! Something went wrong while I was processing your brilliant question.");
    }
});

// Start the bot
client.login(DISCORD_BOT_TOKEN);
