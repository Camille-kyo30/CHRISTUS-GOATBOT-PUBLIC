const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

const FRAME = "✦━━━━━━━━━━━━━━━━━━✦";
const QUOTE = "« Pas de panique, je suis le plus fort. »";
// Token public utilisé par GoatBot pour récupérer les avatars Facebook
const FB_TOKEN = "6628568379%7Cc1e620fa708a1d5696fb991c1bde5662";

// Construit un message encadre style Gojo
function box(lines, closing) {
  return [
    FRAME,
    "🕶️ 𝗚𝗢𝗝𝗢 𝗦𝗔𝗧𝗢𝗥𝗨 🤍",
    FRAME,
    "",
    ...lines,
    "",
    "🌌 " + QUOTE,
    "",
    FRAME,
    closing || "✨ Expansion de Domaine : Préfixe ✨",
    "➜ Éditeur : Camille Uchiha 🎀",
    FRAME
  ].join("\n");
}

/* ====================== CARTE CANVAS THÈME NOËL ====================== */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Petit générateur pseudo-aléatoire (neige identique à chaque carte)
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function drawBackground(ctx, W, H) {
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#07281d");
  grad.addColorStop(0.55, "#0f4a32");
  grad.addColorStop(1, "#5a1120");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Halos
  ctx.fillStyle = "rgba(255, 215, 120, 0.07)";
  ctx.beginPath();
  ctx.arc(880, 90, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 90, 90, 0.07)";
  ctx.beginPath();
  ctx.arc(120, 440, 200, 0, Math.PI * 2);
  ctx.fill();

  // Neige qui tombe
  const rnd = seeded(42);
  for (let i = 0; i < 110; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const r = 1 + rnd() * 3.2;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + rnd() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGarland(ctx, W) {
  const colors = ["#ff3b3b", "#ffd24a", "#3bd16f", "#4ab5ff", "#ff7bd5"];
  // Câble en guirlande
  ctx.strokeStyle = "#1c1c1c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  for (let x = 0; x <= W; x += 4) {
    ctx.lineTo(x, 18 + Math.sin(x / 80 * Math.PI) * 14 + 12);
  }
  ctx.stroke();

  // Ampoules
  let i = 0;
  for (let x = 30; x < W; x += 64) {
    const y = 18 + Math.sin(x / 80 * Math.PI) * 14 + 12;
    const c = colors[i % colors.length];
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.arc(x, y + 14, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#333";
    ctx.fillRect(x - 4, y - 2, 8, 6);
    i++;
  }
}

function drawGround(ctx, W, H) {
  ctx.fillStyle = "#f4f8ff";
  for (let x = -40; x < W + 80; x += 120) {
    ctx.beginPath();
    ctx.ellipse(x, H + 10, 100, 45, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#dfe9f7";
  for (let x = 20; x < W + 80; x += 120) {
    ctx.beginPath();
    ctx.ellipse(x, H + 25, 90, 35, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTree(ctx, cx, baseY) {
  // Tronc
  ctx.fillStyle = "#5b3a1e";
  ctx.fillRect(cx - 10, baseY - 20, 20, 30);
  // Étages
  const tiers = [
    { w: 120, y: baseY - 20 },
    { w: 96, y: baseY - 70 },
    { w: 72, y: baseY - 115 }
  ];
  tiers.forEach((t, i) => {
    ctx.fillStyle = i % 2 ? "#1f8a4c" : "#18733f";
    ctx.beginPath();
    ctx.moveTo(cx - t.w / 2, t.y);
    ctx.lineTo(cx + t.w / 2, t.y);
    ctx.lineTo(cx, t.y - 62);
    ctx.closePath();
    ctx.fill();
  });
  // Boules
  const balls = [
    [cx - 28, baseY - 38, "#ff3b3b"], [cx + 30, baseY - 44, "#ffd24a"],
    [cx - 10, baseY - 88, "#4ab5ff"], [cx + 20, baseY - 100, "#ff7bd5"],
    [cx, baseY - 140, "#ff3b3b"]
  ];
  balls.forEach(([x, y, c]) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  // Étoile
  ctx.fillStyle = "#ffd24a";
  ctx.beginPath();
  const sx = cx, sy = baseY - 188;
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? 7 : 16;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = sx + Math.cos(ang) * rad;
    const py = sy + Math.sin(ang) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSantaHat(ctx, cx, cy) {
  ctx.fillStyle = "#d62828";
  ctx.beginPath();
  ctx.moveTo(cx - 92, cy - 60);
  ctx.quadraticCurveTo(cx - 70, cy - 195, cx + 55, cy - 172);
  ctx.quadraticCurveTo(cx + 95, cy - 130, cx + 92, cy - 60);
  ctx.closePath();
  ctx.fill();

  // Bord blanc
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, cx - 104, cy - 84, 208, 36, 18);
  ctx.fill();

  // Pompon
  ctx.beginPath();
  ctx.arc(cx + 55, cy - 174, 20, 0, Math.PI * 2);
  ctx.fill();
}

// Génère la carte et renvoie le chemin du fichier PNG
async function buildPrefixCard({ userID, userName, title, globalPrefix, threadPrefix }) {
  const W = 1024, H = 500;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");

  drawBackground(ctx, W, H);
  drawGround(ctx, W, H);
  drawTree(ctx, 930, 455);
  drawGarland(ctx, W);

  // Avatar de l'utilisateur
  const cx = 190, cy = 275, r = 105;
  let avatar = null;
  try {
    const res = await axios.get(
      `https://graph.facebook.com/${userID}/picture?width=500&height=500&access_token=${FB_TOKEN}`,
      { responseType: "arraybuffer", timeout: 15000 }
    );
    avatar = await loadImage(Buffer.from(res.data));
  } catch (e) {
    console.error("[prefix] Avatar indisponible:", e.message);
  }

  // Halo doré
  ctx.fillStyle = "rgba(255, 215, 120, 0.25)";
  ctx.beginPath();
  ctx.arc(cx, cy, r + 16, 0, Math.PI * 2);
  ctx.fill();

  if (avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = "#1c3d5a";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#ffd24a";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  drawSantaHat(ctx, cx, cy);

  // Panneau d'informations
  const px = 340, py = 120, pw = 520, ph = 270;
  ctx.fillStyle = "rgba(8, 12, 20, 0.55)";
  roundRect(ctx, px, py, pw, ph, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 210, 74, 0.8)";
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 28);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.fillStyle = "#ffd24a";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(title.toUpperCase(), px + 30, py + 45, pw - 60);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText(userName, px + 30, py + 100, pw - 60);

  ctx.fillStyle = "#cfe3ff";
  ctx.font = "22px sans-serif";
  ctx.fillText("Préfixe global", px + 30, py + 155);
  ctx.fillStyle = "#ff6b6b";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText(String(globalPrefix), px + 30, py + 198, 200);

  ctx.fillStyle = "#cfe3ff";
  ctx.font = "22px sans-serif";
  ctx.fillText("Préfixe de ce chat", px + 290, py + 155, 220);
  ctx.fillStyle = "#6bff9e";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText(String(threadPrefix), px + 290, py + 198, 200);

  ctx.fillStyle = "#ffffff";
  ctx.font = "italic 20px sans-serif";
  ctx.fillText("Mini Bot vous souhaite un Joyeux Noël !", px + 30, py + 245, pw - 60);

  const cacheDir = path.join(__dirname, "cache");
  await fs.ensureDir(cacheDir);
  const file = path.join(cacheDir, `prefix_${userID}_${Date.now()}.png`);
  await fs.writeFile(file, canvas.toBuffer("image/png"));
  return file;
}

// Envoie la carte + le texte encadré ; retombe sur le texte seul en cas d'erreur
async function replyCard(message, event, userName, opts, lines) {
  const body = box(lines);
  const mentions = [{ id: event.senderID, tag: userName }];
  let file = null;
  try {
    file = await buildPrefixCard({ userID: event.senderID, userName, ...opts });
    return await message.reply({ body, mentions, attachment: fs.createReadStream(file) });
  } catch (error) {
    console.error("[prefix] Erreur carte Canvas:", error);
    return message.reply({ body, mentions });
  } finally {
    if (file) setTimeout(() => fs.remove(file).catch(() => {}), 15000);
  }
}

/* ============================== COMMANDE ============================== */

module.exports = {
  config: {
    name: "prefix",
    aliases: [],
    version: "2.0",
    author: "Christus",
    editor: "Camille Uchiha",
    countDown: 10,
    role: 0,
    description: {
      fr: "Change le préfixe du bot dans ce chat ou globalement"
    },
    category: "system",
    guide: {
      fr: "👋 Besoin d aide avec les préfixes ? Voici ce que je peux faire :\n" +
          "╰‣ Tape : {pn} <nouveauPréfixe>\n" +
          "   ↪ Définit un nouveau préfixe pour ce chat uniquement\n" +
          "   ↪ Exemple : {pn} $\n" +
          "╰‣ Tape : {pn} <nouveauPréfixe> -g\n" +
          "   ↪ Définit un nouveau préfixe global (admin uniquement)\n" +
          "   ↪ Exemple : {pn} ! -g\n" +
          "╰‣ Tape : {pn} reset\n" +
          "   ↪ Remet le préfixe par défaut de la config\n" +
          "╰‣ Tape : {pn} refresh\n" +
          "   ↪ Actualise le cache du préfixe pour ce chat\n" +
          "╰‣ Tape simplement : prefix\n" +
          "   ↪ Affiche la carte de Noël avec ton préfixe\n" +
          "🤖 Je suis 🎀MINI BOT🎀🫴, prêt à aider !"
    }
  },

  onStart: async function ({ message, role, args, commandName, event, threadsData, usersData }) {
    const globalPrefix = global.GoatBot.config.prefix;
    const userName = (await usersData.getName(event.senderID)) || "toi";

    if (!args[0]) {
      const threadPrefix = (await threadsData.get(event.threadID, "data.prefix")) || globalPrefix;
      return replyCard(message, event, userName,
        { title: "Mon préfixe", globalPrefix, threadPrefix },
        [
          `👋 Salut ${userName}, tu cherchais mon préfixe ?`,
          `╭‣ 🌐 Global : ${globalPrefix}`,
          `╰‣ 💬 Ce chat : ${threadPrefix}`,
          "🤖 Je suis 🎀MINI BOT🎀🫴",
          `📂 Essaie "${threadPrefix}help" pour voir toutes les commandes.`
        ]);
    }

    if (args[0] === "reset") {
      await threadsData.set(event.threadID, null, "data.prefix");
      return replyCard(message, event, userName,
        { title: "Préfixe réinitialisé", globalPrefix, threadPrefix: globalPrefix },
        [
          `✅ ${userName}, le préfixe du chat a été réinitialisé !`,
          `╭‣ 🌐 Global : ${globalPrefix}`,
          `╰‣ 💬 Ce chat : ${globalPrefix}`,
          "🤖 Je suis 🎀MINI BOT🎀🫴",
          `📂 Essaie "${globalPrefix}help" pour voir toutes les commandes.`
        ]);
    }

    if (args[0] === "refresh") {
      try {
        const threadID = event.threadID;
        if (threadsData.cache && threadsData.cache[threadID]) {
          delete threadsData.cache[threadID].data?.prefix;
        }
        const refreshedPrefix = (await threadsData.get(threadID, "data.prefix")) || globalPrefix;
        return replyCard(message, event, userName,
          { title: "Cache actualisé", globalPrefix, threadPrefix: refreshedPrefix },
          [
            `🔄 ${userName}, le cache du préfixe a été actualisé !`,
            `╭‣ 🌐 Global : ${globalPrefix}`,
            `╰‣ 💬 Ce chat : ${refreshedPrefix}`,
            "🤖 Je suis 🎀MINI BOT🎀🫴",
            `📂 Essaie "${refreshedPrefix}help" pour voir toutes les commandes.`
          ]);
      } catch (error) {
        return message.reply({
          body: box([`❌ ${userName}, impossible d actualiser le préfixe !`]),
          mentions: [{ id: event.senderID, tag: userName }]
        });
      }
    }

    const newPrefix = args[0];
    const setGlobal = args[1] === "-g";

    if (setGlobal && role < 2) {
      return message.reply({
        body: box([`⛔ ${userName}, les droits admin sont requis pour un changement global !`]),
        mentions: [{ id: event.senderID, tag: userName }]
      });
    }

    const currentPrefix = (await threadsData.get(event.threadID, "data.prefix")) || globalPrefix;
    const confirmMessage = box(setGlobal
      ? [
        `⚙️ ${userName}, confirmer le changement du préfixe global ?`,
        `╭‣ Actuel : ${globalPrefix}`,
        `╰‣ Nouveau : ${newPrefix}`,
        "🤖 Réagis pour confirmer !"
      ]
      : [
        `⚙️ ${userName}, confirmer le changement du préfixe du chat ?`,
        `╭‣ Actuel : ${currentPrefix}`,
        `╰‣ Nouveau : ${newPrefix}`,
        "🤖 Réagis pour confirmer !"
      ]);

    return message.reply(confirmMessage, (err, info) => {
      if (err) return;
      global.GoatBot.onReaction.set(info.messageID, {
        author: event.senderID,
        newPrefix,
        setGlobal,
        commandName
      });
    });
  },

  onReaction: async function ({ message, event, Reaction, threadsData, usersData }) {
    const { author, newPrefix, setGlobal } = Reaction;
    if (event.userID !== author) return;
    const userName = (await usersData.getName(event.userID)) || "toi";
    const globalPrefix = global.GoatBot.config.prefix;
    // event.senderID n'existe pas sur une réaction : on le renseigne pour la carte
    const fakeEvent = { ...event, senderID: event.userID };

    if (setGlobal) {
      try {
        global.GoatBot.config.prefix = newPrefix;
        const configPath = global.client.dirConfig || path.join(process.cwd(), "config.json");
        fs.writeFileSync(configPath, JSON.stringify(global.GoatBot.config, null, 2));
        const threadPrefix = (await threadsData.get(event.threadID, "data.prefix")) || newPrefix;
        return replyCard(message, fakeEvent, userName,
          { title: "Préfixe global modifié", globalPrefix: newPrefix, threadPrefix },
          [`✅ ${userName}, le préfixe global est maintenant : ${newPrefix}`]);
      } catch (error) {
        return message.reply(box(["❌ Échec de la sauvegarde du préfixe global."]));
      }
    }

    try {
      await threadsData.set(event.threadID, newPrefix, "data.prefix");
      return replyCard(message, fakeEvent, userName,
        { title: "Préfixe du chat modifié", globalPrefix, threadPrefix: newPrefix },
        [`✅ ${userName}, le préfixe du chat est maintenant : ${newPrefix}`]);
    } catch (error) {
      return message.reply(box(["❌ Erreur de base de données lors de la sauvegarde du préfixe du chat."]));
    }
  },

  onChat: async function ({ event, message, threadsData, usersData }) {
    const triggerText = event.body?.toLowerCase().trim();
    if (!triggerText) return;
    const isTrigger = triggerText === "prefix" || triggerText === "ňč" || triggerText === "nøøbcore";
    if (!isTrigger) return;

    const userName = (await usersData.getName(event.senderID)) || "toi";
    const globalPrefix = global.GoatBot.config.prefix;
    const threadPrefix = (await threadsData.get(event.threadID, "data.prefix")) || globalPrefix;

    return replyCard(message, event, userName,
      { title: "Mon préfixe", globalPrefix, threadPrefix },
      [
        `👋 Salut ${userName}, tu cherchais mon préfixe ?`,
        `╭‣ 🌐 Global : ${globalPrefix}`,
        `╰‣ 💬 Ce chat : ${threadPrefix}`,
        "🤖 Je suis 🎀MINI BOT🎀🫴",
        `📂 Essaie "${threadPrefix}help" pour voir toutes les commandes.`
      ]);
  }
};
  
