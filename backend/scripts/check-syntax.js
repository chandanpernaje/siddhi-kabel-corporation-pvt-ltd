import { createApp } from '../src/app.js';
import * as models from '../src/models/index.js';

const app = createApp();
const modelNames = Object.keys(models);
console.log('Express app initialized cleanly.');
console.log('Registered Mongoose models (' + modelNames.length + '):', modelNames.join(', '));
console.log('App router stack entries:', app._router?.stack?.length || 0);
