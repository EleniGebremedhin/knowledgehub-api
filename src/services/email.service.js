const crypto = require("node:crypto");
const nodemailer = require("nodemailer");
const prisma = require("../config/prisma");
const env = require("../config/env");

const smtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
    })
  : null;

async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    console.warn("Email not sent: SMTP_HOST, SMTP_USER, and SMTP_PASSWORD are required");
    return false;
  }

  try {
    await transporter.sendMail({ from: env.SMTP_FROM, to, subject, text, html });
    return true;
  } catch (error) {
    console.error("Email delivery failed", { message: error.message, to, subject });
    return false;
  }
}

async function sendVerificationForUser(user) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await prisma.emailVerification.create({
    data: { userId: user.id, token: tokenHash, expiresAt }
  });

  const link = `${env.EMAIL_VERIFICATION_URL}?token=${encodeURIComponent(rawToken)}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your KnowledgeHub email",
    text: `Verify your email address: ${link}`,
    html: `<p>Verify your email address:</p><p><a href="${link}">Verify email</a></p>`
  });
}

async function notifyQuestionOwner(question, answer) {
  if (question.author.id === answer.author.id) return;
  await sendEmail({
    to: question.author.email,
    subject: "New answer to your KnowledgeHub question",
    text: `${answer.author.name} answered your question "${question.title}".`
  });
}

async function notifyAnswerAccepted(answer) {
  await sendEmail({
    to: answer.author.email,
    subject: "Your KnowledgeHub answer was accepted",
    text: `Your answer to "${answer.question.title}" was accepted.`
  });
}

module.exports = { sendEmail, sendVerificationForUser, notifyQuestionOwner, notifyAnswerAccepted };
