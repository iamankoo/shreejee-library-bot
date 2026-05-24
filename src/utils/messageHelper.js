const fs = require("fs");
const path = require("path");

const quotesPath = path.join(__dirname, "../../quotes.json");
let quotes = [];
try {
  quotes = JSON.parse(fs.readFileSync(quotesPath, "utf-8"));
} catch (error) {
  console.warn("⚠️ Quotes file not found. Fallback quote will be used.");
}

function getRandomQuote() {
  if (quotes.length === 0) return "Success comes from consistency 📚";
  const randomIndex = Math.floor(Math.random() * quotes.length);
  return quotes[randomIndex].quote;
}

/**
 * Creates an interactive list message with text fallback.
 * WhatsApp doesn't always support interactive lists for unofficial APIs.
 * We send a text message with options formatted clearly.
 */
function createListMenu(title, description, buttonText, sections) {
  let text = `*${title}*\n${description}\n\n`;
  let optionNumber = 1;
  const optionsMap = {}; // mapping number to value

  sections.forEach(section => {
    if (section.title) {
      text += `_${section.title}_\n`;
    }
    section.rows.forEach(row => {
      text += `${optionNumber}️⃣ ${row.title}\n`;
      if (row.description) {
        text += `   ${row.description}\n`;
      }
      optionsMap[optionNumber.toString()] = row.id;
      optionNumber++;
    });
    text += `\n`;
  });

  text += `👉 _Please reply with the number of your choice (e.g., 1)_`;

  return { text, optionsMap };
}

/**
 * Creates button messages with text fallback.
 */
function createButtonMenu(textStr, footer, buttons) {
  let text = `${textStr}\n\n`;
  let optionNumber = 1;
  const optionsMap = {};

  buttons.forEach(btn => {
    text += `${optionNumber}️⃣ ${btn.buttonText.displayText}\n`;
    optionsMap[optionNumber.toString()] = btn.buttonId;
    optionNumber++;
  });

  if (footer) {
    text += `\n_${footer}_`;
  }
  text += `\n\n👉 _Please reply with a number_`;

  return { text, optionsMap };
}

module.exports = {
  getRandomQuote,
  createListMenu,
  createButtonMenu
};
