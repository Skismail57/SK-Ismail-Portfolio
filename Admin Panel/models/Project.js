const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  slug: { type: String, trim: true, default: '' },
  title: { type: String, required: true, trim: true },
  cls: { type: String, trim: true, default: '' },
  repo: { type: String, trim: true, default: '' },
  image: { type: String, trim: true, default: '' },
  live: { type: String, trim: true, default: '' },
  demo: { type: String, trim: true, default: '' },
  tools: { type: [mongoose.Schema.Types.Mixed], default: [] },
  category: { type: String, trim: true, default: 'Web Development' },
  desc: { type: String, trim: true, default: '' },
  highlights: { type: [String], default: [] },
  order: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Project', projectSchema);
