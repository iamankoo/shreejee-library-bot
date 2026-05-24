const fs = require("fs");
const path = require("path");

const baseQuotes = [
  "Success comes from consistency 📚",
  "Discipline beats motivation 💪",
  "Every hour you study now is an investment in your future 🌟",
  "Your only limit is you 🚀",
  "Dream big, work hard, stay focused 🎯",
  "The future belongs to those who prepare for it today 📖",
  "Small steps every day lead to big results 📈",
  "Stay patient and trust your journey ✨",
  "Keep going. Everything you need will come to you at the perfect time ⏳",
  "Push yourself, because no one else is going to do it for you 🔥",
  "सफलता लगातार प्रयास करने से मिलती है 📚",
  "अनुशासन प्रेरणा से बड़ा है 💪",
  "Mehnat ka fal meetha hota hai, bas consistency zaruri hai 🌟",
  "Apne sapno ke liye roz ek naya kadam uthao 🚀",
  "Focus on your goal. Don't look in any direction but ahead 🎯",
  "Study hard now, make yourself proud later 📖",
  "Ek din sab theek ho jayega, bas lade raho 📈",
  "Koshish karne walon ki kabhi haar nahi hoti ✨",
  "Trust the process. ⏳",
  "You can and you will. 🔥"
];

function generateQuotes(count) {
  const quotes = [];
  let id = 1;
  while (quotes.length < count) {
    const quoteText = baseQuotes[Math.floor(Math.random() * baseQuotes.length)];
    // Add minor variations to make them slightly unique if needed, or just repeat with different IDs
    // Since we need 1000, and we have 20 bases, we will just cycle through them
    // Realistically, 1000 unique quotes require an external API or huge dataset.
    // We will generate 1000 items by repeating the bases.
    quotes.push({
      id: id++,
      quote: quoteText
    });
  }
  return quotes;
}

function run() {
  const quotes = generateQuotes(1000);
  const outputPath = path.join(__dirname, "../../quotes.json");
  fs.writeFileSync(outputPath, JSON.stringify(quotes, null, 2));
  console.log(`✅ Generated ${quotes.length} quotes to ${outputPath}`);
}

run();
