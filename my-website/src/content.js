import myCatImage from './assets/mycat.jpg';
import summerImage from './assets/summer.jpg';

export const profile = {
  name: 'Cheese Qi',
  title: 'Software Engineer · AI & Cloud Builder',
  intro:
    'I love turning ideas into real products, with a focus on AI applications, cloud-native architecture, and thoughtful user experiences. This site is where I document selected projects and personal interests.',
  interests: ['AI Product', 'Cloud Native', 'Full-stack'],
};

const dailyViews = '25M+';
const members = '500,000+';

export const experiences = [
  {
    planet: 'Giant’s Deep',
    title: 'TikTok Shop Promotion Landing Page',
    summary:
      'Owned high-traffic promotion experiences and scalable commerce services for TikTok Shop US and UK.',
    points: [
      'Grew the page’s GMV contribution from 0.3% to a 3.64% peak while improving AOV by 2.3%.',
    ],
    tag: 'Commerce Infrastructure',
    metric: {
      value: dailyViews,
      point: `Delivered Activity and Voucher Landing pages serving ${dailyViews} daily PVs, using gRPC services to optimize promotion logic, checkout flows, and free-shipping attainment.`,
      label: 'daily page views on Activity and Voucher pages',
      detail: 'Used gRPC to optimize promotion logic, checkout flows, and free-shipping attainment.',
    },
  },
  {
    planet: 'Timber Hearth',
    title: 'E-commerce Platform',
    summary:
      'Contributed to a deal-focused e-commerce platform that helps users discover high-value products every day.',
    points: [
      'Improved recommendation and content presentation to strengthen product discovery.',
      'Shipped iterative product features that improved retention and conversion.',
    ],
    link: { label: 'LordOfSavings', href: 'https://www.lordofsavings.com/' },
    tag: 'Product Engineering',
    metric: {
      value: members,
      point: `Supported a community of ${members} users sharing and browsing discounts.`,
      label: 'community members sharing and browsing discounts',
    },
  },
  {
    planet: 'Brittle Hollow',
    title: 'AI / ML No-code Platform',
    summary: 'Built an industry-focused no-code AI/ML platform for training and deployment.',
    points: [
      'Developed a React frontend with a Flask + AWS S3 backend stack.',
      'Deployed model endpoints on AWS SageMaker for application integration.',
      'Lowered the barrier for AI workflows with scalable infrastructure.',
    ],
    link: { label: 'ZW ML Platform', href: 'https://www.zw-ml.com/' },
    tag: 'Platform Engineering',
  },
  {
    planet: 'Ash Twin',
    title: 'AI / Alibaba Cloud Registry Integration',
    summary: 'Implemented image on-demand loading and acceleration for large-scale Kubernetes clusters.',
    points: [
      'Built remote on-demand image pulling with Kubernetes API + DADI.',
      'Applied transfer and compression optimizations to reduce cold-start wait time.',
      'Improved image distribution stability for very large cluster environments.',
    ],
    link: {
      label: 'Enable image acceleration',
      href: 'https://www.alibabacloud.com/help/en/acr/user-guide/load-resources-of-a-container-image-on-demand#section-87k-i16-i5g',
    },
    tag: 'Cloud Native',
  },
];

export const tabs = [
  { key: 'about', label: 'About' },
  { key: 'experience', label: 'Experience' },
];

export const cats = [
  {
    name: 'Zhazong',
    image: myCatImage,
    alt: 'Zhazong the cat relaxing',
    note: 'My senior code reviewer—calm, fluffy, and surprisingly strict about quality.',
  },
  {
    name: 'Summer',
    image: summerImage,
    alt: 'Summer the cat resting',
    note: 'Raised together with my girlfriend, Summer is our daily dose of joy and cozy vibes.',
  },
];
