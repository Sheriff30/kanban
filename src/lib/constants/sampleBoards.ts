import type { Board } from '@app-types';

/** What a visitor finds: the challenge's own three boards. */
export const SAMPLE_BOARDS: Board[] = [
  {
    id: '874a9cd2-f55a-5b79-be68-e3a938cf5d21',
    name: 'Platform Launch',
    columns: [
      {
        id: '1c704208-0e51-5e63-93d8-81dd32fd1029',
        name: 'Todo',
        tasks: [
          {
            id: 'ca492a03-b454-5eb0-a508-c5e8c8faaa3d',
            title: 'Build UI for onboarding flow',
            description: '',
            subtasks: [
              {
                id: 'd93f0ca2-75e9-5dbc-9981-1cc8d44048ab',
                title: 'Sign up page',
                isDone: true,
              },
              {
                id: 'da9e1162-4a9a-56a5-a7ce-33b46c4cb41b',
                title: 'Sign in page',
                isDone: false,
              },
              {
                id: 'd52389dc-75c1-5fb2-adf7-591250a2e265',
                title: 'Welcome page',
                isDone: false,
              },
            ],
          },
          {
            id: 'f756feb1-005e-5eed-9f38-5b3c15122d76',
            title: 'Build UI for search',
            description: '',
            subtasks: [
              {
                id: '2c5ad865-2b94-59c0-b763-dca026e44769',
                title: 'Search page',
                isDone: false,
              },
            ],
          },
          {
            id: 'a09e5752-8ddc-5d61-ae19-b3b26c295bd3',
            title: 'Build settings UI',
            description: '',
            subtasks: [
              {
                id: 'c18820fd-f55d-5ddc-a451-34d7517dfc42',
                title: 'Account page',
                isDone: false,
              },
              {
                id: 'dfa9233c-7091-527d-b0e0-4619a28167ce',
                title: 'Billing page',
                isDone: false,
              },
            ],
          },
          {
            id: 'b04ac6bc-bcc4-520a-a7d0-b577f0ad287f',
            title: 'QA and test all major user journeys',
            description:
              'Once we feel version one is ready, we need to rigorously test it both internally and externally to identify any major gaps.',
            subtasks: [
              {
                id: 'ab033e6c-2278-56eb-8b33-0fad4184d145',
                title: 'Internal testing',
                isDone: false,
              },
              {
                id: '9e8f477b-02d2-5891-b2e7-e0cdbfc32024',
                title: 'External testing',
                isDone: false,
              },
            ],
          },
        ],
      },
      {
        id: '584168ed-c3b5-57bf-a6ba-4b0b4c417911',
        name: 'Doing',
        tasks: [
          {
            id: '507f0b4f-808d-5938-8273-b0ad008eae0b',
            title: 'Design settings and search pages',
            description: '',
            subtasks: [
              {
                id: '143a3105-fb9f-5261-828d-807f73e77acf',
                title: 'Settings - Account page',
                isDone: true,
              },
              {
                id: '94c1f921-d346-5a30-b03d-419654741aa3',
                title: 'Settings - Billing page',
                isDone: true,
              },
              {
                id: '4987b168-9703-5dc9-8ee1-c9a19f741344',
                title: 'Search page',
                isDone: false,
              },
            ],
          },
          {
            id: '23911029-c60e-5d85-9ae5-c07428466a76',
            title: 'Add account management endpoints',
            description: '',
            subtasks: [
              {
                id: 'da607e9d-132a-5e10-a082-53e09706a19d',
                title: 'Upgrade plan',
                isDone: true,
              },
              {
                id: '406b67c2-6ac6-5854-b583-a850326557c7',
                title: 'Cancel plan',
                isDone: true,
              },
              {
                id: '157c068e-aa02-529a-a275-7e29bb27a24a',
                title: 'Update payment method',
                isDone: false,
              },
            ],
          },
          {
            id: 'c7eab65b-e442-5883-b245-22e25f88c92e',
            title: 'Design onboarding flow',
            description: '',
            subtasks: [
              {
                id: '56083936-ad7f-534a-99a4-3a061e2e9473',
                title: 'Sign up page',
                isDone: true,
              },
              {
                id: '45824533-6c5b-50f5-9478-c94b3b39796f',
                title: 'Sign in page',
                isDone: false,
              },
              {
                id: 'a5f4bdfc-b05f-5650-a56e-803306bb9bc9',
                title: 'Welcome page',
                isDone: false,
              },
            ],
          },
          {
            id: '127696f0-3a26-59e1-8d0a-cb4c151bad62',
            title: 'Add search enpoints',
            description: '',
            subtasks: [
              {
                id: 'a7d94c1a-48c8-5c53-9cf0-b3974c5de02b',
                title: 'Add search endpoint',
                isDone: true,
              },
              {
                id: '4e574ea2-468d-5829-bbb8-03ecfab48a2f',
                title: 'Define search filters',
                isDone: false,
              },
            ],
          },
          {
            id: '707b97bb-3364-5e5b-80a8-c8fb7a1ca2b0',
            title: 'Add authentication endpoints',
            description: '',
            subtasks: [
              {
                id: '4b8dbe95-fb1d-5bda-b90d-ac0c9978cf6b',
                title: 'Define user model',
                isDone: true,
              },
              {
                id: '084f52d9-565f-5779-8362-d28871d089b8',
                title: 'Add auth endpoints',
                isDone: false,
              },
            ],
          },
          {
            id: 'eba79c8f-8e51-5c1e-96f6-6db807ae287c',
            title: 'Research pricing points of various competitors and trial different business models',
            description:
              "We know what we're planning to build for version one. Now we need to finalise the first pricing model we'll use. Keep iterating the subtasks until we have a coherent proposition.",
            subtasks: [
              {
                id: 'ca3e2730-63d6-5a73-b456-0d4d0557cd74',
                title: 'Research competitor pricing and business models',
                isDone: true,
              },
              {
                id: 'dd33b962-cb7b-5fa9-816c-f2dc2b286626',
                title: 'Outline a business model that works for our solution',
                isDone: false,
              },
              {
                id: '751cc503-52b7-5b27-b591-506d75f80aa2',
                title: 'Talk to potential customers about our proposed solution and ask for fair price expectancy',
                isDone: false,
              },
            ],
          },
        ],
      },
      {
        id: 'b511f6f7-da5f-503a-ac41-3f495a384386',
        name: 'Done',
        tasks: [
          {
            id: '65a7ea35-1438-512c-bc67-d11b84c74ffa',
            title: 'Conduct 5 wireframe tests',
            description: 'Ensure the layout continues to make sense and we have strong buy-in from potential users.',
            subtasks: [
              {
                id: 'b131761e-82bf-5fb0-a7df-6ef498dc3bdc',
                title: 'Complete 5 wireframe prototype tests',
                isDone: true,
              },
            ],
          },
          {
            id: '5126a3d0-1247-5bc5-8039-813059b1bfd6',
            title: 'Create wireframe prototype',
            description: 'Create a greyscale clickable wireframe prototype to test our asssumptions so far.',
            subtasks: [
              {
                id: '215d12fe-85b4-5ffb-be81-0c417fd6a779',
                title: 'Create clickable wireframe prototype in Balsamiq',
                isDone: true,
              },
            ],
          },
          {
            id: '831111ba-0398-5d23-8b6a-0ff643056c35',
            title: 'Review results of usability tests and iterate',
            description: "Keep iterating through the subtasks until we're clear on the core concepts for the app.",
            subtasks: [
              {
                id: 'c1d66849-6e76-52b8-9340-4d1e266cce3e',
                title: 'Meet to review notes from previous tests and plan changes',
                isDone: true,
              },
              {
                id: '59a5d3d0-ec1b-5f2d-b671-4d5a965defa4',
                title: 'Make changes to paper prototypes',
                isDone: true,
              },
              {
                id: '3b84c86c-0b25-5b4f-be8b-7c8cf73082f5',
                title: 'Conduct 5 usability tests',
                isDone: true,
              },
            ],
          },
          {
            id: '6cec72fb-90a6-5404-835f-739279d5d270',
            title: 'Create paper prototypes and conduct 10 usability tests with potential customers',
            description: '',
            subtasks: [
              {
                id: '00584871-4eb5-53cd-95d5-32ba5bb55213',
                title: 'Create paper prototypes for version one',
                isDone: true,
              },
              {
                id: '86f38c03-5ffb-5f6a-836c-d6a0433573d6',
                title: 'Complete 10 usability tests',
                isDone: true,
              },
            ],
          },
          {
            id: '86a45a69-1c4b-551a-b9eb-45f89e715183',
            title: 'Market discovery',
            description:
              'We need to define and refine our core product. Interviews will help us learn common pain points and help us define the strongest MVP.',
            subtasks: [
              {
                id: '78f5c8b7-b534-519e-ac3f-0c7955c6b1fc',
                title: 'Interview 10 prospective customers',
                isDone: true,
              },
            ],
          },
          {
            id: '30ae400e-9777-5e9b-8ff6-8e085382bac4',
            title: 'Competitor analysis',
            description: '',
            subtasks: [
              {
                id: '70dfd2d3-c278-53c4-b803-b6938d4501fe',
                title: 'Find direct and indirect competitors',
                isDone: true,
              },
              {
                id: '32ce6d26-1cb8-5400-93db-60a62fc90d2a',
                title: 'SWOT analysis for each competitor',
                isDone: true,
              },
            ],
          },
          {
            id: '8b4636aa-eda7-592f-852d-f7932f00acc7',
            title: 'Research the market',
            description: 'We need to get a solid overview of the market to ensure we have up-to-date estimates of market size and demand.',
            subtasks: [
              {
                id: 'b6958c49-c1ef-565d-b0ec-6167d31b7fd3',
                title: 'Write up research analysis',
                isDone: true,
              },
              {
                id: 'db7be5b7-056b-5328-b326-94231f00aba7',
                title: 'Calculate TAM',
                isDone: true,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'b26c1c84-6b60-5338-863a-0961c1f6acde',
    name: 'Marketing Plan',
    columns: [
      {
        id: 'ef1ee278-3a21-5af2-aaf8-6f7405500cf0',
        name: 'Todo',
        tasks: [
          {
            id: '09888a24-cbfc-5cce-97a2-dd9e3a17f04c',
            title: 'Plan Product Hunt launch',
            description: '',
            subtasks: [
              {
                id: '05126e77-eac3-5379-a13f-4ee096ae0dd8',
                title: 'Find hunter',
                isDone: false,
              },
              {
                id: '2e701750-5ed7-5cfe-9d58-b8414f552af4',
                title: 'Gather assets',
                isDone: false,
              },
              {
                id: '2b2e2969-a05c-5f45-a4b3-67c597c0b168',
                title: 'Draft product page',
                isDone: false,
              },
              {
                id: 'a88ef160-6906-5967-9d74-088418688bef',
                title: 'Notify customers',
                isDone: false,
              },
              {
                id: '7e22842f-6700-5ba0-b24c-27b0dfc049bd',
                title: 'Notify network',
                isDone: false,
              },
              {
                id: '060ae45d-4ab4-5131-b644-97e3eb33a736',
                title: 'Launch!',
                isDone: false,
              },
            ],
          },
          {
            id: '44385f82-2293-515c-95cc-03106a0b9e67',
            title: 'Share on Show HN',
            description: '',
            subtasks: [
              {
                id: 'b87e492c-4c43-588f-9576-34e981e5d1d6',
                title: 'Draft out HN post',
                isDone: false,
              },
              {
                id: '4ab257f7-dcab-563e-bde9-f25b57bd6226',
                title: 'Get feedback and refine',
                isDone: false,
              },
              {
                id: '64ec6be8-90e1-5baf-b86b-8787a793c61e',
                title: 'Publish post',
                isDone: false,
              },
            ],
          },
          {
            id: '8e726353-5afa-5dc4-8bc1-33f35d1e762b',
            title: 'Write launch article to publish on multiple channels',
            description: '',
            subtasks: [
              {
                id: '6eefd8f5-01c2-5197-a772-70d6770cc603',
                title: 'Write article',
                isDone: false,
              },
              {
                id: 'c45c97fd-730c-521b-8c6a-eebed45dc0d0',
                title: 'Publish on LinkedIn',
                isDone: false,
              },
              {
                id: '7ba9be3c-c6c0-5e58-8276-86713fd809ce',
                title: 'Publish on Inndie Hackers',
                isDone: false,
              },
              {
                id: 'c3e7cfb1-a657-5ea2-b431-fa4856202f66',
                title: 'Publish on Medium',
                isDone: false,
              },
            ],
          },
        ],
      },
      {
        id: 'e1412368-7967-5204-aca0-85971e2d9bdd',
        name: 'Doing',
        tasks: [],
      },
      {
        id: 'cd0c9351-7f11-5d8a-8a69-63650ac22c07',
        name: 'Done',
        tasks: [],
      },
    ],
  },
  {
    id: '0e5df87b-64ec-548b-8e8c-a66c71cf83ef',
    name: 'Roadmap',
    columns: [
      {
        id: '955588a3-f9a9-5474-935d-88e2a137ee27',
        name: 'Now',
        tasks: [
          {
            id: '948a2ec4-78c9-5b77-843b-15205810acdf',
            title: 'Launch version one',
            description: '',
            subtasks: [
              {
                id: '38654214-c3b7-5222-8552-5c6c26c58bc5',
                title: 'Launch privately to our waitlist',
                isDone: false,
              },
              {
                id: 'b115c7bc-a22f-5b78-b3ac-aa5568b2fc9f',
                title: 'Launch publicly on PH, HN, etc.',
                isDone: false,
              },
            ],
          },
          {
            id: 'a12a1f95-b5f9-5866-b89a-ef98a7ac1fc2',
            title: 'Review early feedback and plan next steps for roadmap',
            description:
              "Beyond the initial launch, we're keeping the initial roadmap completely empty. This meeting will help us plan out our next steps based on actual customer feedback.",
            subtasks: [
              {
                id: '52fb1e19-dad1-508d-9de7-09b8fe160e0e',
                title: 'Interview 10 customers',
                isDone: false,
              },
              {
                id: '7be77dc3-61c4-5979-a282-aa1b4c6758b7',
                title: 'Review common customer pain points and suggestions',
                isDone: false,
              },
              {
                id: '26d7f17c-3bbd-5dd5-ae8f-8f5ae8acc65c',
                title: 'Outline next steps for our roadmap',
                isDone: false,
              },
            ],
          },
        ],
      },
      {
        id: '922b0656-5307-59ce-9584-34c1f3d00a77',
        name: 'Next',
        tasks: [],
      },
      {
        id: '6c8edb27-21ed-5c9d-8483-f0345cef1f84',
        name: 'Later',
        tasks: [],
      },
    ],
  },
];
