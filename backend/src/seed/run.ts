import { migrate } from '../database/db.js';
import { seed } from './seed.js';

migrate();
await seed();
console.log('Seed done.');
