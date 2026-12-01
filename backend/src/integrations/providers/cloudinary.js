import { v2 as cloudinary } from 'cloudinary';
import env from '../../config/env.js';
import { registerProvider } from '../registry.js';

const TEST_IMAGE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAen63UQAAAAASUVORK5CYII=';

registerProvider({
  id: 'cloudinary',
  label: 'Cloudinary',
  category: 'media',
  fields: [
    { key: 'cloudName', label: 'Cloud name', type: 'text', required: true, placeholder: 'my-cloud' },
    { key: 'apiKey', label: 'API key', type: 'text', required: true, placeholder: '123456789012345' },
    { key: 'apiSecret', label: 'API secret', type: 'password', required: true, placeholder: '••••••••' },
  ],
  secretFields: ['apiSecret'],

  fromEnv() {
    const { cloudName, apiKey, apiSecret } = env.cloudinary;
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
  },

  validate(creds) {
    if (!creds?.cloudName) return 'cloudName is required';
    if (!creds?.apiKey) return 'apiKey is required';
    if (!creds?.apiSecret) return 'apiSecret is required';
    return null;
  },

  /**
   * Cloudinary uses a shared-singleton SDK. We re-call `cloudinary.config()`
   * every time the resolver asks for a fresh client, so the global config is
   * always current with whatever creds resolver returns.
   */
  buildClient(creds) {
    cloudinary.config({
      cloud_name: creds.cloudName,
      api_key: creds.apiKey,
      api_secret: creds.apiSecret,
    });
    return cloudinary;
  },

  async test(creds) {
    try {
      cloudinary.config({
        cloud_name: creds.cloudName,
        api_key: creds.apiKey,
        api_secret: creds.apiSecret,
      });
      const result = await cloudinary.uploader.upload(TEST_IMAGE, {
        folder: 'budswiser/_test',
        public_id: `test-${Date.now()}`,
        overwrite: true,
      });
      // Cleanup: try to delete the test image (best-effort)
      cloudinary.uploader.destroy(result.public_id).catch(() => {});
      return { ok: true, message: `Connected as ${result.cloud_name || creds.cloudName}` };
    } catch (err) {
      return { ok: false, message: err.message || 'Cloudinary test failed' };
    }
  },
});
