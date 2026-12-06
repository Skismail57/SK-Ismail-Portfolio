const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
  ip: String,
  userAgent: String,
  location: {
    country: String,
    city: String
  },
  path: String,
  visitorKey: String,
  visitWindow: Number,
  timestamp: {
    type: Date,
    default: Date.now
  }
});
visitorSchema.index({ visitorKey: 1, visitWindow: 1 }, { unique: true, sparse: true });

const projectViewSchema = new mongoose.Schema({
  projectId: String,
  views: {
    type: Number,
    default: 0
  },
  lastViewed: {
    type: Date,
    default: Date.now
  }
});

const projectViewVisitSchema = new mongoose.Schema({
  projectId: {
    type: String,
    required: true
  },
  visitorKey: {
    type: String,
    required: true
  },
  visitWindow: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});
projectViewVisitSchema.index(
  { projectId: 1, visitorKey: 1, visitWindow: 1 },
  { unique: true }
);
projectViewVisitSchema.index({ timestamp: 1 }, { expireAfterSeconds: 3600 });

const resumeDownloadSchema = new mongoose.Schema({
  ip: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const skillSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    default: 'fas fa-code'
  },
  order: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const certificateSchema = new mongoose.Schema({
  filename: {
    type: String,
    required: true
  },
  originalName: String,
  description: String,
  order: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Real-user monitoring (RUM): performance metrics captured in the browser via
// the Performance API and beaconed on page load. Rows self-expire after 30 days
// so the collection never grows without bound.
const performanceSchema = new mongoose.Schema({
  path: String,
  device: String,           // 'mobile' | 'tablet' | 'desktop'
  connection: String,       // effective network type, when available
  ttfb: Number,             // time to first byte (ms)
  fcp: Number,              // first contentful paint (ms)
  lcp: Number,              // largest contentful paint (ms)
  cls: Number,              // cumulative layout shift (unitless)
  loadTime: Number,         // full page load (ms)
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
});
performanceSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = {
  Visitor: mongoose.model('Visitor', visitorSchema),
  ProjectView: mongoose.model('ProjectView', projectViewSchema),
  ProjectViewVisit: mongoose.model('ProjectViewVisit', projectViewVisitSchema),
  ResumeDownload: mongoose.model('ResumeDownload', resumeDownloadSchema),
  Skill: mongoose.model('Skill', skillSchema),
  Certificate: mongoose.model('Certificate', certificateSchema),
  PerformanceMetric: mongoose.model('PerformanceMetric', performanceSchema)
};
