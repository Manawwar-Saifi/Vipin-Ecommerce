import nodemailer from 'nodemailer';
import env from '../../config/env.js';
import { registerProvider } from '../registry.js';

registerProvider({
  id: 'smtp',
  label: 'SMTP (Email)',
  category: 'email',
  fields: [
    { key: 'host', label: 'SMTP host', type: 'text', required: true, placeholder: 'smtp.gmail.com' },
    { key: 'port', label: 'Port', type: 'number', required: true, placeholder: '587' },
    { key: 'secure', label: 'Use TLS (port 465)', type: 'boolean', required: false },
    { key: 'user', label: 'Username', type: 'text', required: true, placeholder: 'you@example.com' },
    { key: 'pass', label: 'Password / App password', type: 'password', required: true, placeholder: '••••••••' },
    { key: 'fromName', label: 'From name', type: 'text', required: false, placeholder: 'BudsWiser' },
    { key: 'fromEmail', label: 'From email', type: 'text', required: false, placeholder: 'hello@budswiser.com' },
  ],
  secretFields: ['pass'],

  fromEnv() {
    const { host, port, user, pass } = env.smtp;
    if (!host || !user || !pass) return null;
    return {
      host,
      port: Number(port) || 587,
      secure: Number(port) === 465,
      user,
      pass,
      fromName: 'BudsWiser',
      fromEmail: user,
    };
  },

  validate(creds) {
    if (!creds?.host) return 'host is required';
    if (!creds?.port) return 'port is required';
    if (!creds?.user) return 'user is required';
    if (!creds?.pass) return 'pass is required';
    return null;
  },

  buildClient(creds) {
    return nodemailer.createTransport({
      host: creds.host,
      port: Number(creds.port),
      secure: Boolean(creds.secure) || Number(creds.port) === 465,
      auth: { user: creds.user, pass: creds.pass },
    });
  },

  async test(creds) {
    try {
      const transporter = nodemailer.createTransport({
        host: creds.host,
        port: Number(creds.port),
        secure: Boolean(creds.secure) || Number(creds.port) === 465,
        auth: { user: creds.user, pass: creds.pass },
      });
      await transporter.verify();
      return { ok: true, message: `Connected to ${creds.host}:${creds.port}` };
    } catch (err) {
      return { ok: false, message: err.message || 'SMTP test failed' };
    }
  },
});
