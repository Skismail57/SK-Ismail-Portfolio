/* ===========================================================================
   Single source of truth for portfolio project data.

   This file is intentionally written so it can be loaded *unchanged* by both
   runtimes, which keeps the Projects section and the /projects/:slug case-study
   pages from ever drifting apart:

     - The browser loads it as a classic script  ->  window.PORTFOLIO_DATA
     - The server requires it (CommonJS)         ->  module.exports

   Only facts that already exist in the portfolio are stored here. `highlights`
   are the capabilities named in each project's own description - nothing is
   invented (no metrics, no client names, no outcomes).
   =========================================================================== */
(function () {
  'use strict';

  var githubUser = 'Skismail57';

  /* Icon key -> human readable technology name. `Object.keys(tech)` is also
     used by the client to decide whether a chip renders an icon or text. */
  var tech = {
    python: 'Python', flask: 'Flask', pandas: 'Pandas', scikitlearn: 'Scikit-learn',
    jupyter: 'Jupyter Notebook', matplotlib: 'Matplotlib', react: 'React', nextjs: 'Next.js',
    nodejs: 'Node.js', express: 'Express.js', mongodb: 'MongoDB', jwt: 'JWT', django: 'Django',
    postgresql: 'PostgreSQL', celery: 'Celery', solidity: 'Solidity', ethereum: 'Ethereum',
    web3js: 'Web3.js', html5: 'HTML5', css3: 'CSS3', sqlite: 'SQLite', docker: 'Docker',
    java: 'Java', spring: 'Spring Boot', typescript: 'TypeScript', tailwindcss: 'Tailwind CSS',
    mysql: 'MySQL', redis: 'Redis', elasticsearch: 'Elasticsearch', kubernetes: 'Kubernetes',
    aws: 'AWS', fastapi: 'FastAPI', streamlit: 'Streamlit', plotly: 'Plotly',
    kafka: 'Apache Kafka', githubactions: 'GitHub Actions', android: 'Android'
  };

  /* A tool entry is either an icon key (string) or { name, short } when there is
     no brand icon for it. */
  var T = function (name, short) { return { name: name, short: short }; };

  var projects = [
    {
      slug: 'upi-fraud-detection',
      title: 'UPI Fraud Detection Using Machine Learning',
      cls: 'UPIFraudDetector',
      repo: 'UPI-Fraud-Detection',
      image: 'images/upi-project.png',
      live: '',
      tools: ['python', 'flask', 'pandas', 'scikitlearn', 'jupyter', 'matplotlib'],
      category: 'AI/ML',
      desc: 'Advanced UPI Fraud Detection System using machine learning and deep learning techniques. Features real-time transaction monitoring, multi-model ensemble detection, ML-based system using Flask API, Random Forest, SVM, and Logistic Regression algorithms to identify fraudulent transactions in real-time.',
      highlights: [
        'Real-time transaction monitoring',
        'Multi-model ensemble detection',
        'Random Forest, SVM and Logistic Regression classifiers',
        'Flask API for model serving',
        'Machine learning and deep learning techniques'
      ]
    },
    {
      slug: 'ai-student-management-system',
      title: 'AI-Powered Student Management System',
      cls: 'StudentManagementSystem',
      repo: 'AI-StudentMS',
      image: 'images/AI-Powered-Student-Management-System.png',
      live: '',
      tools: ['react', 'nextjs', 'nodejs', 'express', 'mongodb', 'jwt'],
      category: 'Web Development',
      desc: 'A full-stack AI-powered student management platform with role-based portals for admin, faculty, students, and parents, featuring attendance, analytics, GPA tracking, curriculum management, reports, notifications, and academic support tools.',
      highlights: [
        'Role-based portals for admin, faculty, students and parents',
        'Attendance tracking and analytics',
        'GPA tracking',
        'Curriculum management',
        'Reports and notifications',
        'Academic support tools'
      ]
    },
    {
      slug: 'health-stack-system',
      title: 'Health-Stack-System',
      cls: 'HealthStackSystem',
      repo: 'Health-Stack-System',
      image: 'images/hospital-project.png',
      live: '',
      tools: ['python', 'django', 'postgresql', 'celery', 'jwt', T('Django REST Framework', 'DRF'), T('Django Channels', 'WS'), T('SSLCommerz', 'SSL')],
      category: 'Web Development',
      desc: 'Comprehensive Django-based hospital and clinic management platform. Manages patients, appointments, admissions, EHR, prescriptions/PDFs, pharmacy and billing. Includes role-based dashboards, real-time chat, Celery tasks, DRF APIs documented with drf-spectacular, and SSLCommerz payments.',
      highlights: [
        'Patient, appointment and admission management',
        'Electronic health records (EHR)',
        'Prescriptions with PDF generation',
        'Pharmacy and billing modules',
        'Role-based dashboards',
        'Real-time chat',
        'Celery background tasks',
        'REST APIs documented with drf-spectacular',
        'SSLCommerz payment integration'
      ]
    },
    {
      slug: 'blockelect-blockchain-voting-system',
      title: 'BLOCKELECT – Blockchain Voting System',
      cls: 'BlockchainVotingSystem',
      repo: 'BLOCKELECT-BlockchainVoting-System',
      image: 'images/voting-project.png',
      live: '',
      tools: ['solidity', 'ethereum', 'web3js'],
      category: 'Blockchain',
      desc: 'A web3 voting system that ensures secure voter authentication, immutability of votes, and transparent, real-time election results using cryptographic methods and smart contracts on the Ethereum blockchain.',
      highlights: [
        'Secure voter authentication',
        'Immutable vote storage',
        'Transparent, real-time election results',
        'Cryptographic methods and smart contracts',
        'Built on the Ethereum blockchain'
      ]
    },
    {
      slug: 'django-todo-list-user-authentication',
      title: 'Django To-Do List with User Authentication',
      cls: 'DjangoTodoList',
      repo: 'Django-To-Do-List_with_User_Authentication',
      image: 'images/Django-To-Do-List_with_User_Authentication.png',
      live: '',
      tools: ['python', 'django', 'html5', 'css3', 'sqlite', 'postgresql', 'docker'],
      category: 'Web Development',
      desc: 'A secure Django-based To-Do List application with user authentication, task management, and responsive design. Features include user registration, login/logout, CRUD operations for tasks, and custom error pages. Built with Django 5.0, HTML5, CSS3, and SQLite/PostgreSQL support. Ready for deployment with Docker.',
      highlights: [
        'User registration and login/logout',
        'CRUD operations for tasks',
        'Task management',
        'Responsive design',
        'Custom error pages',
        'SQLite and PostgreSQL support',
        'Docker-ready deployment'
      ]
    },
    {
      slug: 'nextcart-ai-ecommerce-platform',
      title: 'NEXTCART – Full-Stack AI E-Commerce Platform',
      cls: 'NextCart',
      repo: 'NEXTCART_Full-_Stack_AI-Powered_E-Commerce_Platform',
      image: 'images/Nextcart Full-_Stack_AI-Powered_E-Commerce_Platform.png',
      live: '',
      tools: ['react', 'nextjs', 'typescript', 'tailwindcss', 'java', 'spring', 'mysql', 'jwt', 'redis', 'elasticsearch', 'docker', 'kubernetes', 'aws'],
      category: 'Web Development',
      desc: 'A complete, production-ready full-stack e-commerce platform built with Next.js 14 (frontend), Core Java 17 (monolith backend), and Spring Boot Microservices (scalable backend). Features AI-powered recommendations, NEXA AI chatbot, voice assistant, fraud detection, price history analysis, and more!',
      highlights: [
        'Next.js 14 front end',
        'Core Java 17 monolith backend',
        'Spring Boot microservices backend',
        'AI-powered recommendations',
        'NEXA AI chatbot',
        'Voice assistant',
        'Fraud detection',
        'Price history analysis'
      ]
    },
    {
      slug: 'jarvis-ai-assistant',
      title: 'Jarvis AI Assistant',
      cls: 'JarvisAssistant',
      repo: 'Jarvis-AI-Assistant',
      image: 'images/jarvis.png',
      live: '',
      tools: ['python', 'fastapi', 'react', T('ChromaDB', 'Chroma')],
      category: 'AI/ML',
      desc: 'AI Voice Assistant (JARVIS) with FastAPI + React. Voice interaction, PC control, ChromaDB vector memory, biometric auth, smart-home integrations, and luxury neon UI.',
      highlights: [
        'Voice interaction',
        'PC control',
        'ChromaDB vector memory',
        'Biometric authentication',
        'Smart-home integrations'
      ]
    },
    {
      slug: 'ecommerce-intelligence-decision-analytics',
      title: 'E-Commerce Intelligence & Decision Analytics',
      cls: 'EcommerceAnalytics',
      repo: 'E-Commerce-Intelligence-Decision-Analytics-Platform',
      image: 'images/E-Commerce-Intelligence-Decision-Analytics-Platform.png',
      live: '',
      tools: ['python', 'pandas', 'postgresql', 'fastapi', 'streamlit', 'plotly', 'scikitlearn', T('XGBoost', 'XGB')],
      category: 'Data Science',
      desc: 'End-to-End e-Commerce Analytics Platform with ML-Powered Customer Intelligence, Demand Forecasting, Churn Detection, and Interactive neon-themed Dashboard for Data-Driven Business Decisions.',
      highlights: [
        'ML-powered customer intelligence',
        'Demand forecasting',
        'Churn detection',
        'Interactive analytics dashboard'
      ]
    },
    {
      slug: 'banking-profitability-risk-analytics',
      title: 'Banking Profitability & Risk Analytics Platform',
      cls: 'BankingRiskAnalytics',
      repo: 'Banking-Customer-Profitability-and-Risk-Analytics-Platform',
      image: 'images/Banking-Customer-Profitability-and-Risk-Analytics-Platform.png',
      live: '',
      tools: ['python', 'fastapi', 'postgresql', 'kafka', 'redis', 'streamlit', 'docker', 'kubernetes', 'githubactions'],
      category: 'Data Science',
      desc: 'Production-grade hybrid batch + real-time banking analytics platform for customer profitability, risk intelligence, anomaly detection, early warnings, ML-driven decisions, and executive analytics. Built with Python, FastAPI, PostgreSQL, Kafka/Redpanda, Redis, Streamlit, Docker, Kubernetes, and CI/CD.',
      highlights: [
        'Customer profitability analytics',
        'Risk intelligence',
        'Anomaly detection',
        'Early-warning systems',
        'ML-driven decisions',
        'Executive analytics'
      ]
    },
    {
      slug: 'weatherapp-android-fastapi',
      title: 'WeatherApp – Android + FastAPI',
      cls: 'WeatherApp',
      repo: 'WeatherApp-Android-FastAPI',
      image: 'images/WeatherApp-Android-FastAPI.png',
      live: '',
      tools: ['java', 'android', 'python', 'fastapi', T('Open-Meteo', 'Meteo')],
      category: 'Mobile Apps',
      desc: 'A modern Android weather application built with Java, FastAPI, and Open-Meteo, providing real-time weather, hourly forecasts, 7-day forecasts, historical weather data, city search, and location-based weather updates.',
      highlights: [
        'Real-time weather',
        'Hourly and 7-day forecasts',
        'Historical weather data',
        'City search',
        'Location-based weather updates'
      ]
    }
  ];

  var data = { githubUser: githubUser, tech: tech, projects: projects };

  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  if (typeof window !== 'undefined') window.PORTFOLIO_DATA = data;
})();
