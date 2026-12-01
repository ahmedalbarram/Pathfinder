import type { DomainId, PhaseId } from "../types";
import { SKILLS } from "./index";

export interface QuizQuestion {
  prompt: string;
  options: [string, string, string];
  answer: string;
  explanation: string;
}

export type QuizQuestionMode = "mcq" | "truefalse" | "essay";
export type QuizMode = QuizQuestionMode | "mixed";
export type FormattedQuizQuestion = QuizQuestion & { mode: QuizQuestionMode };

const q = (prompt: string, answer: string, wrong1: string, wrong2: string, explanation: string): QuizQuestion => ({
  prompt,
  options: [answer, wrong1, wrong2],
  answer,
  explanation,
});

type PhaseQuizzes = Record<PhaseId, QuizQuestion[]>;
export const QUIZ_QUESTION_COUNT = 15;

/** Short, track-specific checks run after the learner completes each phase. */
export const QUIZZES: Record<DomainId, PhaseQuizzes> = {
  cybersecurity: {
    foundations: [
      q("What does DNS primarily do?", "Maps domain names to IP addresses", "Encrypts files on a device", "Assigns user permissions", "DNS helps clients find the network address for a domain name."),
      q("Which part of the CIA triad means systems and data are reachable when needed?", "Availability", "Confidentiality", "Integrity", "Availability is about reliable, timely access to systems and information."),
      q("What does least privilege mean?", "Give each account only the access it needs", "Give everyone administrator access", "Disable access reviews", "Limiting permissions reduces the impact of mistakes and compromised accounts."),
    ],
    practice: [
      q("What is a common cause of SQL injection?", "Putting untrusted input into a query without safe parameterization", "Using HTTPS", "Hashing a password", "Parameterized queries keep data separate from SQL instructions."),
      q("What is the main difference between hashing and encryption?", "Hashing is designed to be one-way; encryption is reversible with a key", "Hashing always uses two keys", "Encryption cannot protect stored data", "A hash is used for integrity or password verification; encryption allows authorized recovery."),
      q("Where should hands-on offensive security practice happen?", "In systems you own or have explicit authorization to test", "On any public server", "On a work network without asking", "Testing must stay within an explicitly authorized scope."),
    ],
    specialization: [
      q("What does a SIEM help an analyst do?", "Collect and search security events from multiple sources", "Replace all endpoint updates", "Guarantee that no attack succeeds", "A SIEM brings event data together so teams can investigate and detect activity."),
      q("What is a sensible early incident-response action when a device is actively compromised?", "Contain it to limit further spread while preserving evidence", "Delete all logs immediately", "Publish its credentials", "Containment limits damage; evidence should be preserved for investigation."),
      q("What should a penetration tester confirm before scanning a system?", "The written scope and rules of engagement", "That the system has no owner", "That findings will stay secret from the client", "Authorization and scope define what can be tested and how."),
    ],
    portfolio: [
      q("What makes a lab write-up useful to another learner?", "Clear steps, evidence, impact and the lesson learned", "Only a screenshot of the final flag", "A list of tools with no context", "A reproducible explanation shows both the work and the reasoning."),
      q("What should you do before publishing a security report?", "Remove passwords, tokens and personal data", "Include every discovered secret", "Copy another person's report", "Redact sensitive information before sharing evidence publicly."),
      q("A strong vulnerability report should explain…", "How to reproduce the issue and why it matters", "Only the tester's preferred tool", "A guaranteed business loss amount", "Reproduction and impact help the owner prioritize and validate a finding."),
    ],
  },
  web: {
    foundations: [
      q("Why use semantic HTML elements such as <nav> and <main>?", "They describe structure for browsers, assistive tools and maintainers", "They automatically encrypt a page", "They replace CSS", "Semantic markup communicates the purpose of page regions."),
      q("What does async/await help you work with?", "Promises and asynchronous operations", "CSS selectors", "Git branches", "Async/await is syntax for handling promise-based work."),
      q("What is a Git commit?", "A recorded snapshot of project changes", "A database password", "A deployed website", "Commits record changes in the repository history."),
    ],
    practice: [
      q("In React, what is state for?", "Values that change over time and affect the rendered UI", "Permanent HTML comments", "Server DNS records", "Updating state lets React render the interface for the new value."),
      q("What does a TypeScript type check help catch?", "Some invalid value and API usage before runtime", "Every possible logic bug", "Slow internet connections", "Static types catch classes of mistakes, but do not prove a program is bug-free."),
      q("What should a web form's client-side validation be paired with?", "Server-side validation of the submitted data", "A hidden submit button", "A CSS animation", "Clients can be bypassed, so the server must validate inputs too."),
    ],
    specialization: [
      q("What is an HTTP API route responsible for?", "Receiving a request and returning a defined response", "Styling a heading", "Resolving a Git merge", "Routes define how a server handles requests and responses."),
      q("Why use a database transaction for related writes?", "To commit the group together or roll it back", "To make every query public", "To bypass validation", "Transactions help preserve consistency across related operations."),
      q("How should a session cookie be handled?", "Use secure cookie settings and keep its contents protected", "Place the password in the URL", "Store the session secret in browser-visible source", "Session protections reduce exposure and prevent easy theft or forgery."),
    ],
    portfolio: [
      q("What makes a full-stack project easier to review?", "A working demo, setup steps and a clear README", "Only a folder of source files", "A screenshot with no project link", "Reviewers need to run or inspect the project and understand its purpose."),
      q("What should a deployment checklist include?", "Environment variables, database setup and a production build", "A developer's private password", "Deleting the source repository", "A repeatable checklist catches configuration issues before release."),
      q("Why include tests in a portfolio application?", "They show expected behavior and help prevent regressions", "They make requirements unnecessary", "They guarantee the app has no defects", "Tests document important behavior and catch some future breakages."),
    ],
  },
  data: {
    foundations: [
      q("What does a SQL GROUP BY do?", "Groups rows so aggregate calculations can be made per group", "Encrypts a table", "Sorts files in a folder", "GROUP BY partitions result rows by one or more selected values."),
      q("What does a confidence interval communicate?", "A range of plausible values under a stated method and assumptions", "The exact value of every future observation", "A guarantee that a model is correct", "Intervals express uncertainty about an estimated quantity."),
      q("Why use a primary key?", "To identify each row uniquely", "To store charts", "To hide missing values", "A primary key provides a unique row identifier."),
    ],
    practice: [
      q("How should missing values be handled in pandas?", "Inspect why they are missing, then choose an appropriate treatment", "Always replace them with zero", "Delete every column containing one", "The correct treatment depends on the data and the question being answered."),
      q("What is a good first step before choosing a chart?", "Clarify the comparison or pattern you want readers to see", "Pick the most colorful chart", "Remove all labels", "Chart choice should follow the analytical question and data type."),
      q("Why split data into training and test sets?", "To estimate performance on data the model did not train on", "To make training labels private", "To increase the number of features", "A held-out test set gives a less biased estimate of generalization."),
    ],
    specialization: [
      q("What is data leakage in machine learning?", "Information from outside the training process improperly influences a model", "A database backup", "A chart with missing labels", "Leakage can make evaluation look better than real-world performance."),
      q("What does precision measure?", "The share of predicted positives that are truly positive", "The share of every row that is correct", "The number of model parameters", "Precision focuses on the correctness of positive predictions."),
      q("What is one purpose of a neural network validation set?", "Guide model choices without using the final test set", "Replace the input data", "Store model credentials", "Validation data supports tuning; the test set should stay held out for final evaluation."),
    ],
    portfolio: [
      q("What should an end-to-end data project explain?", "The question, data preparation, analysis and conclusions", "Only the model name", "Only the final chart", "A clear project connects the original question to the evidence and result."),
      q("Why keep a record of data cleaning decisions?", "So the analysis can be reviewed and reproduced", "To make the source data impossible to find", "To avoid documenting assumptions", "Documented transformations make the result auditable and repeatable."),
      q("What is a responsible way to state a project result?", "Describe what the data supports and note its limitations", "Claim the result proves universal causation", "Hide the sample size", "Honest conclusions distinguish evidence from assumptions and limits."),
    ],
  },
  cloud: {
    foundations: [
      q("What does least privilege mean for cloud IAM?", "Grant only the permissions needed for a task", "Use one shared administrator account", "Make every storage bucket public", "Narrow permissions limit the impact of mistakes and compromised credentials."),
      q("What is a Linux file permission used for?", "Control which users can read, write or execute a file", "Choose a cloud region", "Compress a container image", "Permissions govern access to files and directories."),
      q("In the shared responsibility model, who secures the cloud account's identity settings?", "The customer is responsible for configuring their identities and access", "The provider always chooses the customer's passwords", "No one", "The provider secures the cloud infrastructure while customers secure their configuration and use."),
    ],
    practice: [
      q("What is a container image?", "A packaged template used to create containers", "A running virtual network", "A Kubernetes user account", "A container is launched from an image containing its app and dependencies."),
      q("What does `terraform plan` do?", "Shows proposed infrastructure changes before applying them", "Deletes every resource immediately", "Encrypts Terraform files", "A plan previews changes so they can be reviewed before apply."),
      q("What does a subnet define in a VPC?", "A range of IP addresses within a virtual network", "A Docker build step", "A monitoring alert", "Subnets divide a virtual network address space into smaller segments."),
    ],
    specialization: [
      q("What is a Kubernetes Service commonly used for?", "Providing a stable network endpoint for a set of Pods", "Building a Docker image", "Replacing cluster access controls", "Pods can change; a Service gives clients a stable way to reach matching Pods."),
      q("Which signal is a numeric measurement collected over time?", "A metric", "A runbook", "A container layer", "Metrics are measurements such as request rate, latency or CPU use."),
      q("What does an SLO describe?", "A target level of reliability for a service", "A source code license", "A Kubernetes image tag", "An SLO sets a measurable reliability objective for a service."),
    ],
    portfolio: [
      q("Why keep infrastructure in code for a portfolio deployment?", "It makes the setup reviewable and repeatable", "It hides how the service runs", "It removes the need for access controls", "Infrastructure code records how resources are created and changed."),
      q("What should a deployment dashboard help answer?", "Whether the service is healthy and where a failure may be", "What a user's password is", "Which color the code editor uses", "Useful monitoring connects service health signals to operator action."),
      q("What belongs in a production-style project README?", "Architecture, setup, deployment and known limitations", "A real cloud secret key", "Only the project title", "Documentation lets others understand and reproduce the deployment safely."),
    ],
  },
  design: {
    foundations: [
      q("What is visual hierarchy for?", "Helping people notice and understand information in order", "Making every element equally prominent", "Reducing text contrast", "Hierarchy guides attention through size, contrast, spacing and placement."),
      q("What is a good purpose for user interviews?", "Learn about user experiences and needs with open questions", "Prove your first design is correct", "Replace all usability testing", "Interviews gather context; they do not guarantee that an idea is valid."),
      q("Why use components in a design tool?", "Reuse consistent interface patterns and update them together", "Hide the design from teammates", "Automatically conduct user research", "Components support consistency and efficient changes across screens."),
    ],
    practice: [
      q("What does a user flow describe?", "The steps a person takes to complete a task", "A color palette", "A database schema", "Flows map actions and decisions through an experience."),
      q("What is a wireframe useful for?", "Exploring layout and structure before visual polish", "Proving accessibility automatically", "Choosing production analytics", "Wireframes help test information structure early and cheaply."),
      q("What helps text remain readable on a background?", "Sufficient contrast between foreground and background", "Using the same color for both", "Making every label tiny", "Contrast supports legibility for people with different vision needs."),
    ],
    specialization: [
      q("What is a design token?", "A named reusable value such as a color or spacing size", "A user password", "A usability test participant", "Tokens let teams reuse and maintain design decisions consistently."),
      q("What should keyboard accessibility include?", "Visible focus and a logical order for interactive elements", "Mouse-only controls", "Removing button labels", "Keyboard users need to see focus and move through controls predictably."),
      q("Why document component variants?", "So teams know when and how to use each state", "To stop components from being reused", "To replace user testing", "Documentation helps designers and engineers apply patterns consistently."),
    ],
    portfolio: [
      q("What makes a UX case study persuasive?", "It explains the problem, decisions, evidence and outcome", "Only polished mockups", "A list of design tools", "A case study should show the reasoning and evidence behind the design."),
      q("How should you present research findings?", "Separate observed evidence from assumptions and recommendations", "Present every opinion as a proven fact", "Remove participant context", "Clear evidence and limitations make research more useful."),
      q("What is useful to include when presenting a redesign?", "Before-and-after screens plus the task each change supports", "Only a gradient sample", "No explanation of the user problem", "Connecting design changes to user needs makes the work reviewable."),
    ],
  },
  mobile: {
    foundations: [
      q("What does `await` do inside an async function?", "Waits for a promise to settle before continuing that function", "Creates a new Git branch", "Styles a native button", "Await lets asynchronous code be written in a sequential style."),
      q("Why use version control for a mobile app?", "Track changes and collaborate safely", "Publish directly to app stores", "Replace application testing", "Git records project history and supports collaboration."),
      q("Why make touch targets large enough?", "So controls are easier to activate accurately", "So the app uses more battery", "So text cannot be translated", "Comfortable touch targets reduce accidental taps and improve accessibility."),
    ],
    practice: [
      q("What does a React Native component describe?", "A reusable piece of interface and its behavior", "A Play Store review", "A database index", "Components compose the screens and interactions in a React Native app."),
      q("What is a navigation parameter commonly used for?", "Passing context such as an item ID to another screen", "Storing an app signing key", "Changing a user's phone settings", "Route parameters carry data needed by the destination screen."),
      q("What should an app show while remote data is loading?", "A clear loading state and a path for errors", "An empty screen with no feedback", "A success message before the response", "Explicit loading and error states make network behavior understandable."),
    ],
    specialization: [
      q("Why cache data for offline use?", "Keep useful parts of the app available during network interruptions", "Guarantee the cache is always current", "Avoid handling errors", "Caching can improve resilience but still needs freshness and error rules."),
      q("When should a mobile app request a permission?", "When the user reaches a feature that needs it and its purpose is clear", "At every launch without explanation", "For features that never use it", "Contextual permission requests help users understand why access is needed."),
      q("What is a useful purpose of a component test?", "Check that a screen or component behaves as expected", "Submit an app to the store", "Create a push notification token", "Component tests verify focused pieces of interface behavior."),
    ],
    portfolio: [
      q("What is valuable evidence for a published mobile project?", "A working build, source code and a short demo", "Only an app icon", "A private signing credential", "A reviewer needs a way to see the app and inspect how it was built."),
      q("Why run a beta with real users?", "Find usability and device issues before a wider release", "Guarantee a five-star rating", "Avoid collecting feedback", "Small beta releases reveal problems on real devices and workflows."),
      q("What should be excluded from a public app repository?", "Signing secrets and private API credentials", "A setup guide", "A license file", "Secrets must stay outside source control and public artifacts."),
    ],
  },
  genai: {
    foundations: [
      q("What is a safe way to handle an AI API key?", "Keep it on the server and out of browser-visible code", "Put it in a public repository", "Include it in a prompt", "Server-side secrets reduce the chance of exposing credentials to users."),
      q("What is a token in a language model context?", "A piece of text the model processes", "A user's login cookie", "A cloud subnet", "Models split input and output into tokens, which affect context and cost."),
      q("What is a good first step before calling a model API?", "Understand the request format, limits and error responses", "Assume every response is valid JSON", "Send private data by default", "API clients should handle the contract, limits and failures deliberately."),
    ],
    practice: [
      q("What makes a prompt easier to evaluate?", "Clear instructions and a defined output format", "Changing the task on every run", "Removing the user's context", "Specific instructions make expected behavior easier to check."),
      q("What should a production LLM app do if a request fails?", "Handle the error and give the user a useful recovery path", "Show an unhandled stack trace", "Claim the answer is complete", "Graceful error handling is part of a reliable user experience."),
      q("Why might an application stream a model response?", "To show useful output progressively while generation continues", "To make model output factual by itself", "To avoid all network costs", "Streaming improves responsiveness but does not verify correctness."),
    ],
    specialization: [
      q("What is retrieval-augmented generation used for?", "Retrieve relevant source material and provide it as model context", "Train a model from scratch", "Replace access controls", "RAG grounds responses in retrieved information but still needs evaluation."),
      q("What does a tool-using agent need besides a model?", "Clear tool permissions, input checks and stopping conditions", "Unlimited access to every account", "No human oversight", "Guardrails and bounded tools limit unwanted actions."),
      q("What is a useful defense against prompt injection?", "Treat retrieved or user-provided text as untrusted and restrict tool actions", "Let documents override system policy", "Put API keys in retrieved context", "Untrusted text should not be allowed to change privileges or reveal secrets."),
    ],
    portfolio: [
      q("What does an evaluation set help you measure?", "How an AI feature performs on representative examples", "How many colors are in the UI", "Whether a model can never fail", "Evaluation examples make quality checks repeatable and comparable."),
      q("Why test for prompt injection before release?", "To find whether untrusted input can steer behavior or expose data", "To guarantee the model always follows every request", "To remove citations", "Adversarial tests help reveal unsafe tool and data-access behavior."),
      q("What should an AI project report include?", "Known failure modes, evaluation results and safety limits", "Only a best-case screenshot", "A claim of perfect accuracy", "Transparent limitations help reviewers understand real performance."),
    ],
  },
  gamedev: {
    foundations: [
      q("What is an object in object-oriented C#?", "An instance with data and behavior defined by a class", "A Git commit", "A game level file only", "Classes define types; objects are their runtime instances."),
      q("What is a vector useful for in a game?", "Representing a direction or position with components", "Storing player passwords", "Compressing audio", "Vectors describe quantities such as position, direction and velocity."),
      q("What is a core gameplay loop?", "A repeated player action, feedback and resulting choice", "The game's purchase receipt", "A source-control branch", "A loop describes the repeated interaction that makes up play."),
    ],
    practice: [
      q("What is a prefab commonly used for in Unity?", "A reusable configured GameObject", "A C# namespace", "A player account", "Prefabs let teams reuse and update configured objects."),
      q("What does a collision system detect?", "When game objects intersect or contact under the physics rules", "Whether a Git commit is signed", "How a SQL query joins rows", "Collision detection identifies interactions between colliders."),
      q("Why playtest a prototype early?", "To learn whether the core interaction is understandable and enjoyable", "To avoid changing the design", "To guarantee a finished game is bug-free", "Early feedback helps teams adjust before polishing the wrong idea."),
    ],
    specialization: [
      q("What is object pooling used for?", "Reuse objects to reduce repeated creation and destruction", "Save cloud billing details", "Create a new scene for every frame", "Pooling can reduce runtime overhead for frequently reused objects."),
      q("What does a state machine help represent?", "A set of states and allowed transitions", "A list of texture files", "A leaderboard password", "State machines make behavior changes explicit and manageable."),
      q("Why separate camera behavior from character movement?", "To keep responsibilities easier to tune and maintain", "To remove player input", "To disable physics", "Separating systems makes each behavior simpler to change and test."),
    ],
    portfolio: [
      q("What is a useful portfolio game scope?", "A small complete game with a clear core loop", "An unfinished open world with no playtest", "A list of engine features", "A finished, focused release demonstrates delivery and judgment."),
      q("What should a game release page provide?", "A playable build, controls and a short description", "A private developer password", "Only the engine version", "Players and reviewers need to know how to launch and play the game."),
      q("Why gather feedback after release?", "Use player experience to identify improvements and document learning", "To hide bugs from the team", "To replace the source code", "Feedback closes the loop between shipping and improving a product."),
    ],
  },
  qa: {
    foundations: [
      q("What is equivalence partitioning?", "Grouping inputs expected to behave similarly and testing representatives", "Testing only the visual design", "Running every possible input", "Partitions reduce redundant cases while preserving useful coverage."),
      q("What makes a defect report reproducible?", "Clear steps, expected result, actual result and useful evidence", "A vague title only", "A list of every browser installed", "Reproduction details let another person confirm the problem."),
      q("What is risk-based testing?", "Prioritizing tests by likelihood and impact of failure", "Testing only the easiest screens", "Skipping all documentation", "Risk helps focus limited testing time on consequential failures."),
    ],
    practice: [
      q("What should an API test assert?", "Relevant status, response data and behavior for the scenario", "Only that the request was sent", "The color of a browser tab", "Assertions compare actual responses with expected contract behavior."),
      q("What is useful during exploratory testing?", "A charter and notes about actions, observations and questions", "Changing several variables without recording them", "Only clicking the happy path", "A lightweight charter gives exploration focus and keeps findings traceable."),
      q("Why test invalid input?", "To check that the system rejects or handles it safely", "To guarantee every request succeeds", "To avoid checking error messages", "Negative tests verify validation and error handling."),
    ],
    specialization: [
      q("What makes a browser automation locator stable?", "It targets a meaningful role or test identifier", "It depends on a fragile screen coordinate", "It selects the third nested div by accident", "Semantic or intentional locators survive unrelated layout changes better."),
      q("What is a flaky test?", "A test that passes and fails inconsistently without relevant code changes", "A test with a clear assertion", "A manual test plan", "Flakiness makes results unreliable and slows teams down."),
      q("What should a CI test failure include?", "A clear report and artifacts that help reproduce the failure", "Only a green badge", "A production secret", "Reports and traces help developers diagnose failures efficiently."),
    ],
    portfolio: [
      q("What belongs in a test plan?", "Scope, risks, approach, environment and exit criteria", "Only the tool logo", "A promise that there are no bugs", "A plan explains what will be tested and how decisions will be made."),
      q("What is a good way to show automation value?", "Show which critical risks are covered and how failures are diagnosed", "Count tests without context", "Hide skipped tests", "Coverage and useful feedback matter more than raw test count."),
      q("What should be included with a public test portfolio?", "Setup steps, example results and known limitations", "Private credentials", "Only screenshots of the code editor", "A portfolio should be safe to run and honest about its scope."),
    ],
  },
  dataengineering: {
    foundations: [
      q("What does the grain of a fact table describe?", "What one row represents", "The cloud region", "A Python package version", "Grain defines the level of detail in a modeled dataset."),
      q("Why give a database row a primary key?", "Identify it uniquely and reference it reliably", "Make every column encrypted", "Sort rows alphabetically", "Keys support reliable identification and relationships."),
      q("Why should a data pipeline log failures?", "To make problems diagnosable and recovery repeatable", "To hide source data", "To guarantee inputs are correct", "Useful logs provide evidence about what failed and where."),
    ],
    practice: [
      q("What does idempotent ingestion mean?", "Repeating a run does not create unintended duplicate effects", "Every run deletes the source", "A job can run only once", "Idempotency makes retries safer and more predictable."),
      q("What is a data warehouse optimized for?", "Analytical queries across large or historical datasets", "Editing a single desktop file", "Rendering a mobile screen", "Warehouses organize data for analysis and reporting workloads."),
      q("Why keep raw and curated data layers separate?", "Preserve source records while publishing cleaned, modeled data", "Prevent any transformations", "Remove lineage", "Layers make pipelines easier to audit and rebuild."),
    ],
    specialization: [
      q("What is a dbt test useful for?", "Check assumptions such as uniqueness, non-null values or relationships", "Deploy a mobile app", "Replace source control", "Data tests turn important model assumptions into repeatable checks."),
      q("What does an Airflow DAG represent?", "Tasks and their dependencies for a workflow", "A database password", "A chart palette", "A DAG describes workflow tasks and the order they depend on."),
      q("What is a data freshness check for?", "Detect whether expected data arrived within an acceptable time", "Measure font size", "Change the source schema automatically", "Freshness checks reveal late or missing updates."),
    ],
    portfolio: [
      q("What should an end-to-end pipeline project show?", "Source ingestion, transformations, orchestration and quality checks", "Only a final spreadsheet", "Only a cloud provider logo", "The project should make the complete data flow reviewable."),
      q("Why document pipeline assumptions?", "So users can judge the result and reproduce the work", "To make the project harder to run", "To hide data limitations", "Assumptions affect how outputs should be interpreted."),
      q("What is a useful portfolio failure demo?", "Show a failed check, its alert and the recovery path", "Delete all logs", "Claim failures never happen", "Operational evidence shows the system can be understood and repaired."),
    ],
  },
  itsupport: {
    foundations: [
      q("What is a good first troubleshooting step?", "Clarify the impact and reproduce the reported issue", "Reinstall every application", "Ask the user to share their password", "A clear, safe symptom check narrows the investigation."),
      q("What does DNS do for a workstation?", "Resolves domain names to network addresses", "Controls screen brightness", "Backs up files automatically", "DNS resolution helps applications find services by name."),
      q("Why identify hardware symptoms before replacing a component?", "To isolate the likely cause and avoid unnecessary changes", "To skip user communication", "To remove device records", "Structured diagnosis saves time and protects working equipment."),
    ],
    practice: [
      q("Where can Windows service and application errors be reviewed?", "Event Viewer logs", "A CSS stylesheet", "A Git tag", "Windows event logs record useful system and application events."),
      q("What does a Linux file permission control?", "Who can read, write or execute a file", "The system time zone", "The Wi-Fi channel", "Permissions define access for owner, group and other users."),
      q("What does DHCP commonly provide to a device?", "Network configuration such as an IP address", "A user support ticket", "A disk encryption key", "DHCP can assign addresses and related network settings."),
    ],
    specialization: [
      q("What does multi-factor authentication add?", "Another proof of identity beyond a password", "A shared admin account", "A public file share", "MFA requires additional evidence to reduce risk from stolen passwords."),
      q("What is a PowerShell pipeline useful for?", "Pass structured command output to another command", "Encrypt the monitor", "Replace endpoint patching", "Pipelines connect commands while preserving structured objects."),
      q("What does least privilege mean for support accounts?", "Use only the access needed for the task", "Give every technician permanent global admin", "Share one password with all users", "Scoped permissions reduce the impact of mistakes or account compromise."),
    ],
    portfolio: [
      q("What makes a support runbook useful?", "Clear symptoms, safe steps, expected results and escalation guidance", "A list of administrator passwords", "An undocumented screenshot", "Runbooks help another technician resolve an issue consistently."),
      q("What should a support ticket avoid?", "Unnecessary passwords and sensitive personal information", "A concise problem summary", "The resolution steps", "Tickets should contain useful evidence without exposing secrets."),
      q("How can a device health script help a service desk?", "Collect consistent diagnostic information for troubleshooting", "Silently change every system setting", "Replace the need for user consent", "A safe read-only report can make diagnosis faster and more consistent."),
    ],
  },
  networkengineering: {
    foundations: [
      q("Which device forwards traffic between different IP networks?", "A router", "A keyboard", "A monitor", "Routers use network addresses and routing tables to move packets between networks."),
      q("What does a subnet mask help identify?", "Which part of an IP address represents the network", "The Wi-Fi password", "The web page language", "The mask separates the network prefix from the host portion."),
      q("What does DNS usually resolve?", "A domain name to an IP address", "A file to a password", "A MAC address to a user name", "DNS lets devices locate services using readable names."),
    ],
    practice: [
      q("What does a VLAN do on a managed switch?", "Separates devices into logical Layer 2 networks", "Encrypts every file on a laptop", "Assigns public domain names", "VLANs create logical broadcast domains on shared switching infrastructure."),
      q("What is a useful first check when one host cannot reach a gateway?", "Check its address, mask, gateway and link state", "Replace the core router immediately", "Disable all network logs", "Verify local configuration and connectivity before making wider changes."),
      q("What does traceroute help reveal?", "The sequence of network hops toward a destination", "The contents of an encrypted file", "The computer's CPU temperature", "Traceroute provides a view of the route and where responses stop."),
    ],
    specialization: [
      q("What does a router use to choose a destination path?", "Its routing table and route-selection rules", "The screen resolution", "The user's browser history", "Routes are selected from learned or configured network prefixes and metrics."),
      q("Why use an access control list on a network device?", "To allow or deny selected traffic based on rules", "To increase monitor brightness", "To rename every host automatically", "ACLs filter traffic according to defined source, destination and protocol criteria."),
      q("What is a safe purpose for a network automation script?", "Collect or validate device configuration consistently", "Change every device without a review", "Store admin passwords in a public repository", "Automation is safer when scoped, reviewed and designed to be repeatable."),
    ],
    portfolio: [
      q("What should a network design portfolio include?", "A topology, IP plan, configurations and validation evidence", "Only a router brand logo", "An undisclosed production password", "A useful design explains the decisions and shows that the network was tested."),
      q("Why document VLAN and subnet choices?", "So another engineer can understand and maintain the design", "To make troubleshooting impossible", "To hide network dependencies", "Clear documentation supports operations and future change."),
      q("What is a useful capstone test?", "Show expected connectivity and a documented failure-recovery scenario", "Claim the network can never fail", "Remove all configuration backups", "Testing expected and failure behavior makes the design more credible."),
    ],
  },
  embedded: {
    foundations: [
      q("What does a microcontroller GPIO pin commonly do?", "Read a digital input or control a digital output", "Store a cloud database", "Resolve a DNS name", "GPIO pins connect firmware to digital signals on external components."),
      q("Why add a current-limiting resistor to a basic LED circuit?", "To keep current within safe limits", "To make the LED store program code", "To create a Wi-Fi connection", "A resistor helps prevent excessive current through the LED and output pin."),
      q("What is one key concern when using a hardware datasheet?", "Check voltage, current and timing limits", "Ignore absolute maximum ratings", "Use a random pin assignment", "Datasheet limits help avoid damaging parts and misconfiguring interfaces."),
    ],
    practice: [
      q("What is debouncing used for?", "Reducing false repeated button transitions", "Compressing sensor readings into images", "Encrypting a firmware binary", "Mechanical switches can produce multiple rapid transitions from one press."),
      q("Which bus commonly uses SDA and SCL lines?", "I2C", "HDMI", "Ethernet", "I2C uses a data line and a clock line for communication between devices."),
      q("What should firmware do when a sensor reading is out of range?", "Handle or report the invalid reading safely", "Assume it is always correct", "Disable every watchdog", "Input validation prevents bad measurements from silently driving unsafe behavior."),
    ],
    specialization: [
      q("What is a real-time operating system useful for?", "Scheduling tasks with timing requirements", "Editing a circuit board image", "Replacing all device testing", "An RTOS provides mechanisms for managing concurrent tasks and timing."),
      q("Why use MQTT in many IoT systems?", "It provides lightweight publish-and-subscribe messaging", "It is a physical sensor", "It automatically proves a device is secure", "MQTT is a messaging protocol often used for constrained connected devices."),
      q("Why should a connected device protect its update process?", "To reduce the risk of installing unauthorized or tampered firmware", "To make updates impossible", "To expose its private key", "Authenticated, integrity-checked updates help prevent firmware tampering."),
    ],
    portfolio: [
      q("What makes an embedded project reproducible?", "A schematic, parts list, firmware setup and test steps", "Only a photo of the device", "A binary with no description", "Others need enough information to rebuild and evaluate the prototype."),
      q("What should a device demo explain?", "Its behavior, system boundaries and known limitations", "That it is guaranteed defect-free", "A secret Wi-Fi password", "Clear limits help reviewers understand what has and has not been tested."),
      q("Why include a failure test in an IoT portfolio?", "It shows how the device behaves when connectivity or a sensor fails", "It proves failures cannot happen", "It replaces the circuit diagram", "Robust behavior includes safe handling of foreseeable faults."),
    ],
  },
  productmanagement: {
    foundations: [
      q("What is a product manager primarily responsible for?", "Helping a team solve valuable user problems and achieve product outcomes", "Writing every line of production code", "Approving every design pixel", "Product management connects user needs, business goals and delivery decisions."),
      q("What is a useful first step before proposing a feature?", "Understand the user problem and supporting evidence", "Choose a technology because it is trendy", "Commit to a deadline before discovery", "Evidence-based discovery reduces the risk of building an unnecessary solution."),
      q("What is the difference between an output and an outcome?", "An output is what is shipped; an outcome is the result it creates", "They always mean the same thing", "An outcome is a project team name", "Outcomes describe changes in user or business behavior rather than shipped work."),
    ],
    practice: [
      q("What does an outcome-based roadmap emphasize?", "Problems and results to achieve over a fixed feature checklist", "A list of every possible idea", "Unchangeable dates regardless of evidence", "Outcome roadmaps preserve direction while allowing teams to adapt solutions."),
      q("What is a user story intended to describe?", "A user need and the value they want to achieve", "A technical password", "A guaranteed implementation design", "Stories help explain user value and invite discussion about the solution."),
      q("Why prioritize product work?", "Team capacity is limited, so choices should reflect value, risk and effort", "Every idea can be built at once", "To avoid talking with users", "Prioritization makes trade-offs explicit under limited time and resources."),
    ],
    specialization: [
      q("What should an experiment hypothesis include?", "A proposed change, expected behavior and measurable result", "A feature name only", "A promise that the result will be positive", "A testable hypothesis links an intervention to an observable outcome."),
      q("Why define acceptance criteria?", "To make expected behavior clear and verifiable", "To replace user research", "To guarantee the release has no bugs", "Criteria align the team on what a story must do and how it can be checked."),
      q("What is useful during a product launch review?", "Compare results with success measures and capture what to learn next", "Count announcements only", "Ignore user feedback", "A review checks outcomes and informs future product decisions."),
    ],
    portfolio: [
      q("What makes a strong product case study?", "Research evidence, decisions, trade-offs and measurable success criteria", "A feature mockup with no context", "A claim that everyone will use the product", "A case study shows the reasoning from problem discovery through outcomes."),
      q("How should a PM describe a decision made with limited evidence?", "State assumptions, risks and what evidence would change the decision", "Present uncertainty as certainty", "Hide the trade-off", "Transparent assumptions make decisions easier to evaluate and revisit."),
      q("What should a product portfolio protect?", "User data, private research notes and confidential company details", "Public success metrics", "A clear explanation of the process", "Share work responsibly and remove sensitive or confidential information."),
    ],
  },
  businessanalysis: {
    foundations: [
      q("What is a central goal of business analysis?", "Enable useful change by clarifying needs and solutions", "Write production code for every team", "Approve company expenses", "Business analysis connects a need with a valuable change."),
      q("Why map stakeholders early?", "To understand who is affected and whose input is needed", "To remove users from decisions", "To choose a database", "Stakeholder mapping helps plan discovery and communication."),
      q("What does an as-is process model show?", "How work happens today", "The final software interface only", "A future budget forecast", "An as-is model documents the current workflow and its pain points."),
    ],
    practice: [
      q("What makes a requirement useful to a delivery team?", "It is clear, testable and linked to a need", "It uses vague terms like fast and easy", "It includes a preferred coding language only", "Clear, verifiable requirements reduce conflicting interpretations."),
      q("What does an acceptance criterion describe?", "A condition that must be true for work to be accepted", "A stakeholder's job title", "A project cost estimate", "Acceptance criteria make expected behavior checkable."),
      q("What is a user story primarily intended to capture?", "A user need and the value they want", "A complete technical architecture", "A legal contract", "A story frames a goal from the user's perspective."),
    ],
    specialization: [
      q("What is backlog refinement for?", "Clarifying, splitting and prioritizing upcoming work", "Signing off the annual budget", "Replacing stakeholder feedback", "Refinement prepares work so the team can plan and deliver it."),
      q("Why define a baseline before evaluating a solution?", "To compare outcomes against the prior state", "To avoid measuring results", "To guarantee a positive outcome", "A baseline provides a reference for judging change."),
      q("What is a decision table useful for?", "Showing outcomes for combinations of business conditions", "Drawing a network cable map", "Tracking daily attendance", "Decision tables make complex business rules easier to inspect."),
    ],
    portfolio: [
      q("What should a business analysis case study include?", "Problem evidence, models, requirements and validation", "Only a list of meeting attendees", "Confidential customer records", "A case study should show the reasoning and work products behind the proposal."),
      q("How should you present assumptions in a portfolio?", "Label them clearly and explain how you would validate them", "Present them as confirmed facts", "Hide them from reviewers", "Clear assumptions show where evidence is still needed."),
      q("Why include a to-be process model?", "To explain how the proposed change should improve the workflow", "To document only the current process", "To replace acceptance criteria", "A to-be model communicates the intended future state."),
    ],
  },
  digitalmarketing: {
    foundations: [
      q("What should a marketing objective connect to?", "A target audience and a measurable business outcome", "A platform trend with no audience", "A fixed number of posts only", "Good objectives link audience needs to measurable outcomes."),
      q("What is search intent?", "The goal behind a person's search query", "A social media posting schedule", "A website hosting plan", "Understanding intent helps match content to what searchers need."),
      q("Why research an audience before planning content?", "To make messages and channel choices relevant to real needs", "To avoid defining a campaign goal", "To guarantee viral reach", "Audience research helps focus a campaign on people and needs that matter."),
    ],
    practice: [
      q("What should a social media content calendar include?", "Planned formats, dates, channels and campaign goals", "Only login credentials", "An unreviewed list of trending hashtags", "A calendar helps coordinate content across channels and objectives."),
      q("What does a paid search keyword help determine?", "Which search queries may trigger an ad", "The brand's color palette", "A social account's password", "Keywords and match settings influence when search ads can appear."),
      q("Why test multiple ad creatives?", "To learn which message resonates better with the target audience", "To spend the full budget faster", "To avoid measuring conversions", "Creative tests compare message performance using campaign evidence."),
    ],
    specialization: [
      q("What is a UTM parameter used for?", "Labeling campaign links so visits can be attributed in analytics", "Encrypting a landing page", "Changing an ad's bidding strategy", "UTM tags help identify campaign, source and medium in reports."),
      q("What makes an A/B test interpretable?", "A clear hypothesis and a defined success metric", "Changing many unrelated things at once", "Stopping as soon as one person converts", "A defined test helps isolate what changed and how success is judged."),
      q("What is one limitation of marketing attribution?", "It may not capture every influence on a customer's decision", "It always proves causation", "It removes the need for privacy safeguards", "Attribution models are approximations and can miss offline or cross-device effects."),
    ],
    portfolio: [
      q("What should a campaign case study report?", "Goals, audience, activity, results and limitations", "Only impressions with no objective", "Private user data", "A complete case study connects campaign choices to measured results responsibly."),
      q("How should a sample campaign be presented if it was not run?", "Label it as a proposal and distinguish estimates from actual results", "Invent performance data", "Claim it was a real client campaign", "Transparent labeling keeps the portfolio accurate and trustworthy."),
      q("What is a useful next step after reviewing campaign results?", "Use the evidence to define the next experiment or improvement", "Repeat the same plan regardless of results", "Delete the measurement setup", "A review should inform a specific next action or test."),
    ],
  },
  graphicdesign: {
    foundations: [q("What does visual hierarchy help a design do?", "Guide attention through information in order", "Make every element equally prominent", "Replace the need for a brief", "Hierarchy helps viewers understand what to notice first."), q("Why check color contrast?", "To keep text and controls readable", "To increase file size", "To remove the need for typography", "Sufficient contrast supports legibility and accessibility."), q("What is a vector graphic useful for?", "Scaling artwork without pixelation", "Editing audio levels", "Storing video captions", "Vector paths can scale cleanly to different sizes.")],
    practice: [q("What does a layer mask allow?", "Hide or reveal parts of a layer non-destructively", "Permanently flatten every layer", "Change a vector to audio", "Masks preserve the original pixels while controlling visibility."), q("What should a brand guide define?", "Rules for consistent use of visual identity", "A list of private passwords", "A video export bitrate", "A guide helps teams apply the identity consistently."), q("Why adapt a campaign design to each platform?", "Formats and viewing contexts differ", "All platforms require identical dimensions", "To avoid considering the audience", "Platform constraints affect layout and legibility.")],
    specialization: [q("What is a useful accessibility check for graphics?", "Review contrast and provide meaningful text alternatives", "Use color as the only signal", "Shrink all text", "Accessible graphics communicate beyond color alone."), q("Why package linked assets for handoff?", "So another person can open and update the design reliably", "To hide the source file", "To increase compression artifacts", "A complete handoff includes required assets and fonts."), q("What does bleed provide in print design?", "Extra artwork beyond the trim edge", "A digital color profile", "An animation timeline", "Bleed prevents unprinted slivers after trimming.")],
    portfolio: [q("What strengthens a design case study?", "Brief, iterations, rationale and final applications", "Only a finished image with no context", "Unlicensed assets presented as original", "A case study reveals decisions as well as final craft."), q("What should source files demonstrate?", "Organized, editable work with clear asset ownership", "Flattened artwork only", "Missing fonts and links", "Reviewers need a practical, responsible handoff."), q("How should a designer describe a concept project?", "Clearly label it as self-initiated or speculative", "Claim it was commissioned", "Invent client metrics", "Accurate context builds trust.")],
  },
  videoediting: {
    foundations: [q("What should an editor clarify before cutting?", "Audience, purpose and story", "The final upload bitrate only", "A color effect to use", "The brief guides editorial choices."), q("What does a proxy help with?", "Editing more smoothly using lighter media copies", "Increasing source resolution", "Replacing backups", "Proxies improve playback while linking to original media."), q("What is a J-cut?", "Audio from the next shot begins before its picture", "A transition that deletes dialogue", "A camera lens type", "J-cuts let sound lead the visual transition.")],
    practice: [q("Why monitor dialogue levels?", "To keep speech clear and consistent", "To remove all room tone automatically", "To set the video frame rate", "Consistent dialogue is central to intelligible sound."), q("What do scopes help assess in color work?", "Exposure and color balance", "Script spelling", "Timeline file names", "Scopes provide objective visual signal references."), q("Why add captions?", "To improve access and support viewing without sound", "To change the frame rate", "To replace audio mixing", "Captions make spoken content available to more viewers.")],
    specialization: [q("What is a sensible export check?", "Review the rendered file for picture, sound and format issues", "Assume the timeline preview guarantees final quality", "Delete the project media", "Quality control should inspect the actual delivered file."), q("What does an aspect ratio describe?", "The proportional relationship between width and height", "Audio sample rate", "Color temperature", "Aspect ratio defines frame shape."), q("Why keep project media organized?", "To make revisions and handoff reliable", "To prevent any future edits", "To lower dialogue volume", "Organization helps others locate and relink assets.")],
    portfolio: [q("What should a video portfolio link include?", "The finished cut and enough context to review it", "Only an unlisted rough cut with no note", "A copied work without credits", "Context and proper credits make work reviewable and ethical."), q("How should licensed music be handled?", "Check usage rights and provide required credit", "Assume every online track is free", "Remove the music credit", "Editors must respect licensing terms."), q("What belongs in an edit breakdown?", "A few key decisions and what they contributed", "Every unrelated file on the computer", "Private client information", "A concise breakdown shows editorial judgment.")],
  },
  humanresources: {
    foundations: [q("Why is confidentiality important in HR?", "People information is sensitive and access should be limited", "It makes policies unnecessary", "It guarantees every decision is fair", "HR handles personal data that must be protected."), q("What does workforce planning connect?", "Future work needs with roles and capabilities", "Payroll passwords with marketing posts", "Only office seating", "Planning identifies capability needs and gaps."), q("What supports fair candidate selection?", "Consistent job-related criteria", "Unstructured judgments only", "Different questions for favored applicants", "Structured criteria improve consistency and relevance.")],
    practice: [q("What is a useful onboarding checkpoint?", "A planned check-in to review support and progress", "A public disclosure of personal records", "A one-time policy link only", "Check-ins help identify questions and support needs."), q("What should a development plan reflect?", "Role needs and the employee's growth goals", "A guaranteed promotion date", "Private details unrelated to work", "Development should connect work and learning needs."), q("Why document a performance conversation?", "To preserve clear, factual next steps", "To replace future discussion", "To share it publicly", "Accurate records support continuity and fairness.")],
    specialization: [q("What is a responsible HR metric?", "A clearly defined measure used with privacy safeguards", "A ranking with no context", "A measure collected without purpose", "People metrics require context and careful handling."), q("Why check payroll inputs?", "To reduce errors before payment is processed", "To avoid approvals", "To change job descriptions", "Input controls help keep pay accurate."), q("What should a rewards framework consider?", "Internal fairness and relevant market context", "Only one manager's preference", "A social media trend", "Rewards decisions should use consistent evidence and principles.")],
    portfolio: [q("What should an HR portfolio protect?", "Employee identities and confidential records", "A clear description of process", "Sample anonymized templates", "Sensitive employee information must not be exposed."), q("How should sample HR metrics be shown?", "Use anonymized or synthetic data and label it", "Publish real employee records", "Hide the measure definition", "Safe sample data lets reviewers understand the work without privacy harm."), q("What makes an HR process useful?", "Clear ownership, fair steps and a feedback route", "An undocumented exception for each person", "No escalation path", "Reliable processes are understandable and consistently applied.")],
  },
  projectmanagement: {
    foundations: [q("What does a project charter establish?", "Purpose, scope, stakeholders and success measures", "Every detailed task implementation", "A personal performance review", "A charter authorizes and frames the work."), q("Why create a work breakdown structure?", "To decompose deliverables into manageable work", "To rank employees", "To replace requirements", "A WBS organizes scope into deliverable-oriented components."), q("What does a milestone represent?", "A significant point or deliverable in the schedule", "A recurring team chat", "A budget category only", "Milestones mark important progress events.")],
    practice: [q("What belongs in a risk register?", "Risks, likelihood, impact, owner and response", "Only completed tasks", "Private passwords", "A risk register supports active ownership and response planning."), q("Why prepare a communication plan?", "To share the right project information with the right people", "To eliminate stakeholder questions", "To guarantee no changes", "Planned communication keeps stakeholders appropriately informed."), q("What does a project estimate depend on?", "Scope, assumptions, uncertainty and available evidence", "A random target date", "The project title", "Estimates should make assumptions and uncertainty visible.")],
    specialization: [q("What is a retrospective for?", "Learning from a delivery period and agreeing improvements", "Assigning blame", "Approving all future scope", "Retrospectives focus on improving how the team works."), q("What should change control do?", "Assess and decide on requested changes transparently", "Accept every request without impact review", "Hide changes from stakeholders", "Change control makes impact and decisions visible."), q("When is project closure appropriate?", "After acceptance, handover and required wrap-up", "Before deliverables are reviewed", "When the first task finishes", "Closure confirms completion and transitions ownership.")],
    portfolio: [q("What makes a project plan reviewable?", "Scope, schedule, budget, risks and governance", "A date with no assumptions", "A list of tools only", "A plan should explain how work will be delivered and controlled."), q("How should a schedule risk be communicated?", "State the impact, likelihood and response", "Hide it until the deadline", "Promise it cannot happen", "Transparent reporting supports timely decisions."), q("Why include lessons learned?", "To capture useful improvements for future work", "To claim the project had no issues", "To replace the handover", "Lessons preserve learning beyond the project team.")],
  },
  grc: {
    foundations: [q("What is the main purpose of a governance policy?", "Set direction, responsibilities and decision boundaries", "Store system passwords", "Replace every technical control", "Governance makes accountability and expectations clear."), q("What should a risk assessment consider?", "Likelihood and business impact", "Only the age of a computer", "The color of a dashboard", "Risk decisions need both probability and consequence."), q("What does a security framework provide?", "A structured set of outcomes or controls to guide improvement", "A guarantee that incidents cannot occur", "A list of employee passwords", "Frameworks organize outcomes and practices but do not guarantee security.")],
    practice: [q("What makes a control test useful?", "Defined criteria, evidence and a recorded result", "A verbal guess with no scope", "A policy title only", "Repeatable criteria and evidence make the conclusion reviewable."), q("What should a policy exception include?", "A reason, owner, approval, compensating measures and review date", "A permanent undocumented bypass", "A shared administrator password", "Exceptions need accountability and a plan to manage residual risk."), q("Which statement best describes control evidence?", "A record that supports whether a control operated as expected", "An unrelated screenshot", "A promise that the control exists", "Evidence should be relevant, attributable and tied to the control period.")],
    specialization: [q("What should an auditor do when evidence is incomplete?", "Record the gap and request appropriate additional evidence", "Assume the control passed", "Delete the finding", "Conclusions should match the evidence available."), q("What is residual risk?", "Risk that remains after treatment or controls", "Risk before any assessment", "A risk with no owner", "Treatment reduces risk but rarely eliminates it."), q("Why assess a third-party supplier?", "To understand and manage risks introduced by the supplier relationship", "To share all internal data with the supplier", "To avoid contract reviews", "Supplier due diligence helps manage exposure across the relationship.")],
    portfolio: [q("What should a GRC portfolio protect?", "Real personal, confidential and security-sensitive information", "A clear description of the work", "Fictional sample evidence", "Public examples should not expose confidential organizational details."), q("What makes a risk register actionable?", "Owners, ratings, treatment actions and review dates", "A list of threats without context", "Unverified claims of compliance", "An owner and treatment plan turn assessment into follow-up work."), q("How should a sample control finding be presented?", "State the criteria, evidence, gap, impact and recommended action", "Claim a real organization failed an audit", "Publish unredacted evidence", "A clear, anonymized finding is useful without making unsupported claims.")],
  },
  databaseadmin: {
    foundations: [q("What does a primary key do?", "Uniquely identifies a row in a table", "Encrypts the database backup", "Sorts every query automatically", "A primary key provides a unique row identifier."), q("Why use a foreign key?", "Enforce a relationship between rows and protect referential integrity", "Increase a user's privileges", "Replace every index", "Foreign keys help ensure references point to valid related records."), q("What does a SQL JOIN do?", "Combines related rows from tables", "Starts a database server", "Creates a password", "Joins use related values to return data across tables.")],
    practice: [q("What proves that a backup is useful?", "A successful restore that is validated", "A backup file name", "A scheduled job with no logs", "A restore test shows the backup can actually support recovery."), q("What is least privilege for database roles?", "Grant only the permissions needed for each task", "Make every account a superuser", "Share one admin login", "Narrow permissions reduce the impact of mistakes and compromise."), q("What is a database transaction expected to provide?", "A reliable all-or-nothing unit of work", "Automatic table documentation", "A replacement for a backup", "Transactions help preserve consistency across related changes.")],
    specialization: [q("What does EXPLAIN help a DBA inspect?", "The query plan chosen by the database", "The user's browser history", "The database password", "A query plan shows how the database intends to execute a query."), q("Why can an index improve a query?", "It can reduce the rows or pages that must be scanned", "It always makes writes faster", "It replaces data validation", "Indexes can speed reads but add storage and write overhead."), q("What is replication commonly used for?", "Maintaining copies of data for availability or distribution", "Replacing access control", "Compressing every SQL query", "Replication can support availability, read scaling or data distribution.")],
    portfolio: [q("What should an operations project demonstrate?", "A reproducible setup, tested recovery and measured tuning", "Only a database logo", "A public copy of real customer data", "Reviewers need evidence of reliable and responsible database operation."), q("What belongs in a query tuning report?", "The problem, plan, change and measured result", "A claim that the database is now infinitely fast", "Only the SQL tool name", "Measurements and a before-and-after plan support the change."), q("Why document recovery assumptions?", "So readers understand what data loss and downtime the plan allows", "To hide backup limitations", "To avoid a restore test", "Recovery objectives explain what the procedure is designed to achieve.")],
  },
  technicalwriting: {
    foundations: [q("What should a technical writer identify first?", "The reader and the task the document must help them complete", "A decorative font", "The number of pages", "Audience and task shape the detail and structure needed."), q("What does plain language aim to do?", "Help the intended reader understand and act efficiently", "Remove every technical term", "Make a document sound informal", "Plain language is clear and appropriate to the audience."), q("Why use descriptive headings?", "Help readers scan and find relevant information", "Make all sections look identical", "Replace accurate content", "Headings communicate structure and support navigation.")],
    practice: [q("What makes a tutorial effective?", "A reader can follow the steps and reach a stated outcome", "It lists commands without context", "It hides prerequisites", "A tutorial should guide a learner through a working example."), q("What does an API reference need?", "Accurate parameters, examples, responses and error behavior", "Marketing slogans only", "A screenshot of the code editor", "Developers need precise request and response information."), q("What is a pull request useful for in docs-as-code?", "Reviewing and discussing proposed documentation changes", "Encrypting a Markdown file", "Replacing reader testing", "Version-control review makes changes traceable and collaborative.")],
    specialization: [q("What is a useful accessibility practice in documentation?", "Use a logical heading structure and descriptive link text", "Use color as the only signal", "Skip headings to save space", "Clear structure and links help readers using varied assistive tools."), q("Why make content localization-ready?", "Reduce ambiguity and allow translation without breaking meaning or layout", "Insert idioms in every sentence", "Put several unrelated ideas in each paragraph", "Clear, concise source text is easier to translate and maintain."), q("What helps keep documentation accurate over time?", "Assign ownership and review it when the product changes", "Publish once and never revisit", "Remove version information", "Documentation needs maintainers and change triggers.")],
    portfolio: [q("What should a docs portfolio show?", "Clear examples, audience, process and a way to review the source", "Only a writer biography", "Confidential internal documentation", "A portfolio should demonstrate the work while protecting private information."), q("How can a tutorial's quality be checked?", "Ask a new reader to follow it and observe where they get stuck", "Only check the title", "Assume the author cannot make mistakes", "Task testing finds missing steps and confusing assumptions."), q("What should an API example avoid?", "Real credentials and private production data", "A representative response", "Clearly labeled sample values", "Examples should be safe to copy and must not disclose secrets.")],
  },
  threed: {
    foundations: [q("What is the difference between Object Mode and Edit Mode in Blender?", "Object Mode transforms whole objects; Edit Mode changes their geometry", "They both only adjust render quality", "Edit Mode exports a video", "The modes separate scene-level transforms from mesh editing."), q("What does an object's origin affect?", "The point used for many transforms and rotations", "The texture license", "The frame rate", "The origin is the pivot reference for transforms."), q("What is a mesh made of?", "Vertices, edges and faces", "Only cameras and lights", "Audio clips and keyframes", "Mesh geometry is built from vertices, edges and faces.")],
    practice: [q("What is UV unwrapping for?", "Mapping a 3D surface onto 2D coordinates for textures", "Adding a camera to a scene", "Reducing the monitor resolution", "UV coordinates let textures align with the model surface."), q("What does a camera focal length influence?", "Field of view and perspective appearance", "The mesh's number of vertices", "The animation frame count", "Focal length changes how wide or compressed the view appears."), q("Why credit an external texture in a portfolio?", "To show its source and respect its license terms", "To make a render higher resolution", "To hide who created the original asset", "Asset attribution and license compliance matter in published work.")],
    specialization: [q("What does a keyframe store?", "A value for a property at a specific point in time", "A backup of every scene", "A texture's usage rights", "Animation interpolates values between keyframes."), q("What is an armature used for?", "Providing bones and controls to pose or animate a model", "Creating a UV map automatically", "Setting the image file name", "Armatures provide skeletal structure for posing and deformation."), q("Why test a render at low quality first?", "Catch composition and lighting issues before the final expensive render", "Guarantee the final image has no errors", "Replace saving the project", "Preview renders help iterate quickly before final output.")],
    portfolio: [q("What makes a 3D portfolio project reviewable?", "Final renders, a process breakdown and organized source files", "Only a title with no images", "A model with no context or credits", "Reviewers need both visible results and enough context to assess the work."), q("What should a product visualization communicate?", "The object's important form, materials and intended presentation", "Every modeling shortcut", "Private client data", "Presentation should make the product and its design choices readable."), q("How should a sample brief be presented?", "Label it clearly as self-initiated or speculative", "Claim it was paid client work", "Invent audience metrics", "Honest context helps reviewers understand the project accurately.")],
  },
  blockchain: {
    foundations: [q("What is the main difference between an EOA and a smart contract account on Ethereum?", "An EOA is controlled by a private key; a contract account executes stored bytecode", "EOAs cannot hold ETH", "Contract accounts have no address", "EOAs initiate transactions with private keys, while contracts run code when called."), q("Why does the EVM charge gas for computation?", "To meter resource usage and prevent infinite loops from stalling the network", "To encrypt transaction data", "To replace digital signatures", "Gas prices each opcode so computation and storage are bounded."), q("What does an indexed event parameter in Solidity enable?", "Efficient off-chain filtering of emitted logs", "Free on-chain storage reads", "Automatic token minting", "Indexed event topics allow RPC clients and indexers to filter logs quickly.")],
    practice: [q("What is fuzz testing in Foundry used for?", "Feeding randomized inputs to catch edge-case invariant breaks", "Compressing Solidity bytecode", "Deploying contracts without gas", "Fuzzing tests properties across many generated inputs beyond fixed unit cases."), q("Why separate read calls from state-changing transactions in a dApp?", "Reads are free and instant via RPC, while writes require wallet signing and gas", "Reads cannot return integers", "Writes do not use ABI encoding", "View/pure calls execute locally on a node without submitting an on-chain transaction."), q("What does a custom error in Solidity improve over long revert strings?", "Lower deployment and revert gas costs with typed parameters", "Automatic contract upgrades", "Private transaction execution", "Custom errors encode a 4-byte selector instead of storing full ASCII strings.")],
    specialization: [q("What pattern helps prevent reentrancy vulnerabilities?", "Checks-Effects-Interactions (updating state before external calls)", "Making all functions public", "Removing events from transfers", "Updating internal balances before calling external addresses prevents recursive drains."), q("Why is reading a spot DEX price on-chain unsafe as a sole oracle?", "A flash loan can manipulate spot reserves within a single transaction", "DEX contracts cannot emit events", "Oracles only work on Layer 2", "Single-block spot reserves can be skewed temporarily by flash-borrowed liquidity."), q("What distinguishes optimistic rollups from ZK rollups?", "Optimistic rollups use fraud-proof challenge windows; ZK rollups submit validity proofs", "ZK rollups have no smart contracts", "Optimistic rollups do not post data to L1", "Optimistic rollups assume validity unless challenged, while ZK rollups prove state transitions cryptographically.")],
    portfolio: [q("What makes a smart contract portfolio project trustworthy to reviewers?", "Clear threat model, Foundry unit/fuzz tests, static analysis notes and testnet verification", "Only a frontend screenshot", "Unverified bytecode with no tests", "Reviewers look for test coverage, security reasoning and verifiable contract code."), q("Why include known limitations in protocol documentation?", "To show honest security boundaries and assumptions", "To hide failing tests", "To avoid writing unit tests", "Explicit assumptions and limitations demonstrate mature engineering judgment."), q("What should a dApp UI display during a pending transaction?", "Clear pending state, transaction hash link and error recovery if reverted", "Nothing until the browser reloads", "The user's private key", "Good Web3 UX tracks submission, confirmation and failure states transparently.")],
  },
  mlops: {
    foundations: [q("Why pin dependencies and random seeds in ML training code?", "So experiments and builds can be reproduced reliably across machines", "To increase GPU memory usage", "To skip validation splits", "Reproducibility requires consistent library versions, configs and seeds."), q("What is an experiment tracker like MLflow used for?", "Logging parameters, metrics and model artifacts across runs", "Replacing unit tests", "Encrypting CSV files", "Tracking connects code, data and hyperparameters to each model version."), q("Why use multi-stage Dockerfiles for ML services?", "To keep build tools out of the final runtime image and reduce image size", "To disable health checks", "To run training inside the browser", "Smaller runtime images deploy faster and reduce attack surface.")],
    practice: [q("Why validate incoming payloads with Pydantic or schemas in a model API?", "To reject malformed features early with clear errors before inference", "To retrain the model on every request", "To bypass authentication", "Schema validation prevents silent garbage-in/garbage-out failures."), q("What is an automated evaluation gate in ML CI/CD?", "A check that blocks model promotion if metrics fall below baseline thresholds", "A manual email approval only", "Deleting old datasets", "Automated gates prevent regressions from reaching production."), q("When is batch inference preferred over real-time online serving?", "When predictions can run on a schedule and low per-request latency is not required", "When sub-50ms interactive responses are needed", "When no storage exists", "Batch jobs process large volumes efficiently when immediate answers aren't needed.")],
    specialization: [q("What is data drift in a deployed ML system?", "A shift in live input feature distributions compared to training data", "A syntax error in Python", "A full disk on the CI runner", "Input distribution changes can degrade accuracy even before labels arrive."), q("Why track p95/p99 latency alongside average latency?", "Tail latency reveals slow outliers that degrade user experience", "Averages are always higher than p99", "GPUs only report p99", "Tail percentiles catch queueing and cold-start spikes hidden by averages."), q("What is a shadow deployment?", "Routing mirrored production traffic to a new model without returning its output to users", "Turning off monitoring", "Training on test labels", "Shadowing lets you measure live latency and predictions safely before switching traffic.")],
    portfolio: [q("What belongs in an MLOps portfolio runbook?", "Deployment steps, monitoring signals, alert thresholds and rollback instructions", "Only raw training loss numbers", "Hardcoded cloud passwords", "A runbook shows you can operate and recover the service in production."), q("Why benchmark throughput and latency in your project README?", "To provide concrete evidence of serving performance under load", "To make the README longer", "To avoid containerizing the API", "Measured p95 latency and resource usage prove production readiness."), q("How should model artifacts be linked to code?", "Through versioned registry entries tied to commit hashes and dataset versions", "By emailing pickle files", "By overwriting latest.pkl with no history", "Lineage ensures any production prediction can be traced back to exact code and data.")],
  },
  automation: {
    foundations: [q("What is the first step before building an automation workflow?", "Map the manual process, triggers, edge cases and expected outcome", "Buy every SaaS connector", "Delete error notifications", "Clear process mapping prevents automating a broken or ambiguous workflow."), q("What is a webhook?", "An HTTP callback sent automatically by a service when an event occurs", "A CSS layout rule", "A local spreadsheet formula", "Webhooks push real-time event payloads instead of requiring constant polling."), q("Why verify webhook signatures?", "To confirm the request genuinely came from the expected provider", "To compress JSON payloads", "To double the execution speed", "Signature verification prevents spoofed requests from triggering workflows.")],
    practice: [q("What does idempotency prevent in operations workflows?", "Duplicate side effects like double emails or duplicate CRM records on retries", "API authentication", "JSON formatting", "Using idempotency keys ensures retrying a failed step doesn't duplicate actions."), q("Why add an error branch or dead-letter log to a workflow?", "So failed items are captured for inspection and replay instead of silently disappearing", "To hide API errors from operators", "To disable rate limits", "Error branches preserve failed payloads and alert the team safely."), q("How should API pagination be handled when syncing records?", "Loop through pages/cursors until no next page remains, respecting rate limits", "Fetch only the first 10 records", "Ignore HTTP 429 responses", "Proper pagination ensures large datasets aren't silently truncated.")],
    specialization: [q("Why require structured JSON output when using an LLM inside an automation?", "So downstream nodes can parse fields reliably without brittle string splitting", "To avoid using API keys", "To make prompts longer", "Structured schemas make AI outputs deterministic enough for programmatic routing."), q("When should an AI automation route to human review?", "When confidence is low or the action has high financial/customer risk", "Never, always auto-send", "Only on weekends", "Human-in-the-loop guardrails prevent costly automated mistakes."), q("How should credentials be handled when handing off a workflow to a client?", "Use scoped, least-privilege credentials stored in the platform's secret vault", "Hardcode API keys in HTTP node URLs", "Share personal admin passwords", "Scoped vault credentials protect client systems and simplify rotation.")],
    portfolio: [q("What makes an automation portfolio project convincing?", "Exported workflows, architecture diagram, error-handling proof and measured time saved", "A single screenshot with no explanation", "Hardcoded personal tokens", "Reviewers want to see reliability, edge-case handling and clear business impact."), q("Why document rate limits and failure recovery in an operator guide?", "So non-technical operators know what alerts mean and how to replay failed runs", "To replace testing", "To hide workflow bugs", "Clear SOPs make automations maintainable after handoff."), q("How should sample test runs be demonstrated?", "Use sanitized mock data showing both a normal run and a handled error case", "Run against real customer PII publicly", "Skip testing error paths", "Sanitized test evidence proves the workflow works without exposing private data.")],
  },
  robotics: {
    foundations: [q("In ROS 2, how do nodes typically stream continuous sensor data?", "Through topics using publish/subscribe", "Through one-off SSH commands", "By writing to README files", "Topics provide asynchronous many-to-many streaming for sensor and state data."), q("What is a URDF file used for?", "Describing a robot's physical links, joints and sensor frames", "Storing Wi-Fi passwords", "Compiling Python packages", "URDF defines the kinematic and visual/collision structure of the robot."), q("What does TF2 manage in ROS 2?", "Coordinate frame transforms across robot parts and time", "Database migrations", "Browser cookies", "TF2 tracks how coordinate frames (like base_link and laser) relate over time.")],
    practice: [q("Why test a robotics stack in Gazebo before running on physical hardware?", "To catch transform, sensor and control bugs safely without risking hardware damage", "Because Gazebo replaces all C++ code", "To avoid using ROS 2 topics", "Simulation enables fast, repeatable and safe iteration."), q("What is a rosbag used for?", "Recording and replaying ROS 2 topic data for debugging and regression tests", "Encrypting URDF files", "Powering motors", "Recording real or simulated sensor streams lets you debug deterministically."), q("Why verify QoS (Quality of Service) settings between publisher and subscriber?", "Incompatible QoS policies can prevent nodes from receiving messages", "QoS only changes terminal colors", "QoS sets the robot's battery size", "Matching reliability and durability QoS ensures topics connect properly.")],
    specialization: [q("What does SLAM accomplish for a mobile robot?", "Builds a map of an unknown environment while estimating the robot's pose", "Compiles CMake targets", "Renders 3D product ads", "Simultaneous Localization and Mapping lets robots navigate without pre-made maps."), q("In Nav2, what is the difference between a global and local costmap?", "Global costmap plans the overall route; local costmap avoids nearby dynamic obstacles", "They are identical files", "Local costmap stores user accounts", "Two-tier costmaps balance long-range path planning with reactive obstacle avoidance."), q("Why enforce velocity limits and watchdog timers?", "To stop the robot safely if a node crashes or commands exceed safe bounds", "To increase top speed indefinitely", "To disable LiDAR", "Safety watchdogs and clamping protect both hardware and surroundings.")],
    portfolio: [q("What makes a robotics portfolio project reproducible for reviewers?", "Clean ROS 2 package, URDF/launch files, Nav2 config, tests and a recorded simulation run", "Only a photo of a circuit board", "Absolute paths tied to one laptop", "Reproducible launch files and clear setup instructions let others run your stack."), q("Why include automated launch tests in a robot repo?", "To verify nodes start, communicate and respect safety bounds after code changes", "To replace RViz2", "To avoid writing documentation", "Automated tests catch regressions in topics and transforms early."), q("What should an RViz2 demo video highlight?", "Sensor feeds, TF frames, generated map and the robot navigating around obstacles", "Only an empty terminal", "Private network credentials", "Showing RViz2 alongside Gazebo proves the autonomy stack is actually working.")],
  },
  spatial: {
    foundations: [q("Why do 3D engines prefer quaternions over Euler angles for rotations?", "Quaternions avoid gimbal lock and interpolate smoothly", "Quaternions use fewer than 2 numbers", "Euler angles only work in 2D", "Quaternions represent 3D orientations cleanly without axis-locking artifacts."), q("What does WebXR's reference space define?", "The coordinate origin and tracking bounds (e.g. local-floor) for an XR session", "The CSS font family", "The server database schema", "Reference spaces anchor head and controller poses relative to the user's floor or room."), q("Why does OpenXR matter for native VR/AR development?", "It provides a cross-vendor standard API for headsets, controllers and hand tracking", "It is a video compression format", "It only runs on one headset brand", "OpenXR lets one codebase target multiple XR runtimes and devices.")],
    practice: [q("Which locomotion pattern helps reduce motion sickness in VR?", "Teleportation and snap turning with comfort vignettes", "Unbounded fast acceleration with forced camera roll", "Disabling head tracking", "Matching visual motion to inner-ear expectations reduces VR discomfort."), q("What is AR hit-testing used for?", "Casting a ray from screen or controller into real-world planes to place virtual objects", "Testing server rate limits", "Compressing audio files", "Hit-testing finds real-surface intersections for accurate AR placement."), q("Why must world-space UI text in XR be larger and higher-contrast than desktop UI?", "Headset pixel density and viewing distance make small text hard to read", "XR has no fonts", "Low contrast improves frame rate", "Legible typography in 3D space prevents eye strain.")],
    specialization: [q("Why is hitting 72–90+ FPS critical in stereo XR rendering?", "Dropped frames cause judder and physical discomfort in headsets", "Higher FPS reduces file size", "XR headsets cannot render below 60Hz", "Consistent frame pacing is essential for presence and user comfort."), q("What does draw call batching/instancing improve?", "Reduces CPU-to-GPU overhead so scenes stay within tight XR frame budgets", "Adds more polygons automatically", "Replaces spatial anchors", "Fewer draw calls free up CPU and GPU time per frame."), q("How does HRTF spatial audio improve an XR experience?", "It simulates how human ears perceive sound direction and distance in 3D space", "It doubles the screen resolution", "It disables microphone input", "Directional audio cues guide user attention naturally in 360-degree space.")],
    portfolio: [q("What should an XR portfolio project include besides source code?", "Target device/emulator notes, comfort choices, frame-time metrics and a demo video", "Only a 3D model file", "Unoptimized 10 FPS scenes", "Reviewers need to see both interaction quality and performance discipline."), q("Why document frame-time or draw-call measurements?", "It proves the experience runs smoothly within real headset budgets", "To hide missing features", "Because WebXR has no FPS", "Measured performance separates prototypes from shippable XR apps."), q("What makes an XR interaction feel intuitive?", "Clear hover/grab feedback, comfortable reach and predictable physics or snapping", "Hidden controls with no visual cues", "Tiny distant buttons", "Immediate visual, audio or haptic feedback makes 3D interactions clear.")],
  },
  solutionseng: {
    foundations: [q("What is the main goal of technical discovery?", "Uncover the buyer's architecture, pain points and measurable success criteria", "Read every slide in a product deck", "Quote the highest price immediately", "Discovery aligns technical capabilities with the customer's real business problem."), q("How does a Solutions Engineer differ from a typical Account Executive?", "The SE owns technical credibility, discovery, demos, POCs and architecture fit", "The SE only writes legal contracts", "The SE never speaks to customers", "SEs partner with AEs to win technical validation and trust."), q("What are technical win criteria?", "The agreed conditions proving the solution solves the buyer's technical requirements", "A random feature checklist", "A verbal promise with no metrics", "Clear win criteria keep demos and POCs focused on what matters to close.")],
    practice: [q("What is the Tell-Show-Tell structure in a technical demo?", "State the customer outcome, demonstrate the workflow live, then tie it back to value", "Click through every settings menu", "Show raw logs for 30 minutes", "Tell-Show-Tell keeps audiences engaged around outcomes rather than UI tours."), q("Why use a Mutual Action Plan (MAP) for a Proof of Concept?", "It aligns both teams on scope, owners, dates and pass/fail metrics", "It replaces product documentation", "It extends the POC indefinitely", "A MAP prevents scope creep and ensures timely technical sign-off."), q("Why do SEs prototype small API or webhook scripts?", "To prove real integration feasibility with the customer's stack quickly", "To replace the customer's engineering team", "To bypass security reviews", "A focused prototype de-risks integration questions early in the deal.")],
    specialization: [q("How should an SE answer a security questionnaire item that the product does not yet support?", "Be honest, explain current controls or workarounds, and never overpromise", "Mark everything yes", "Ignore the question", "Credibility is an SE's greatest asset; inaccurate security claims create legal and trust risk."), q("What belongs in a Sales-to-Customer-Success handoff pack?", "As-built architecture, success criteria, known constraints and stakeholder context", "Only the invoice amount", "Nothing—CS should re-ask everything", "A thorough handoff prevents customers from repeating discovery after signing."), q("Why should SEs share structured field feedback with Product Management?", "Aggregated deal-blocker data helps Product prioritize high-impact capabilities", "To complain about individual deals", "To rewrite the roadmap alone", "Connecting product gaps to customer impact drives better roadmap decisions.")],
    portfolio: [q("What makes a Solutions Engineering portfolio stand out?", "A realistic scenario with discovery notes, C4 diagram, working API prototype and POC plan", "Only a generic resume", "Confidential employer customer data", "A full pre-sales pack demonstrates both technical depth and communication."), q("Why use sanitized or fictionalized scenarios in a public SE portfolio?", "To protect real customer confidentiality while showing realistic problem solving", "To avoid drawing diagrams", "Because B2B buyers don't use APIs", "Public portfolios must never leak real client architectures or data."), q("What should a recorded SE demo showcase?", "A concise problem-led narrative, clean live prototype and clear next steps", "15 minutes of silent typing", "Unexplained acronyms", "Clarity, pacing and outcome framing are core pre-sales skills.")],
  },
};

function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Build additional track- and phase-specific checks from the published curriculum. */
function supplementalQuestions(domain: DomainId, phase: PhaseId): QuizQuestion[] {
  const phaseSkills = SKILLS.filter((skill) => skill.domain === domain && skill.phase === phase);
  const trackSkills = SKILLS.filter((skill) => skill.domain === domain);
  const allTopics = [...new Set(trackSkills.flatMap((skill) => skill.topics ?? []))];
  const allOutcomes = [...new Set(trackSkills.map((skill) => skill.outcome ?? skill.summary))];
  const candidates: QuizQuestion[] = [];

  phaseSkills.forEach((skill, skillIndex) => {
    const topics = skill.topics?.length ? skill.topics : [skill.outcome ?? skill.summary];
    topics.forEach((topic, topicIndex) => {
      const stems = [
        `Which topic is covered in "${skill.title}"?`,
        `Which concept would you study while working through "${skill.title}"?`,
        `Which subject belongs to the "${skill.title}" part of this track?`,
      ];
      const distractors = shuffled(allTopics.filter((item) => item !== topic));
      const wrong = distractors.length >= 2 ? distractors : shuffled(allOutcomes.filter((item) => item !== topic));
      if (wrong.length < 2) return;
      candidates.push(q(stems[(skillIndex + topicIndex) % stems.length], topic, wrong[0], wrong[1], `This topic is part of ${skill.title}.`));
    });

    const outcome = skill.outcome ?? skill.summary;
    const otherOutcomes = shuffled(allOutcomes.filter((item) => item !== outcome));
    if (otherOutcomes.length >= 2) {
      candidates.push(q(`What is a key learning outcome of "${skill.title}"?`, outcome, otherOutcomes[0], otherOutcomes[1], `The curriculum lists this as an outcome for ${skill.title}.`));
    }
  });

  // Keep 12 additional checks beyond the three curated questions for every phase.
  // Curriculum phases have multiple listed topics; this fallback also protects newly added tracks.
  const source = candidates.length ? candidates : phaseSkills.map((skill) => q(`What is the focus of "${skill.title}"?`, skill.summary, "An unrelated topic outside this track", "A task from a different learning field", skill.summary));
  let expanded = [...source];
  for (let index = 0; expanded.length < QUIZ_QUESTION_COUNT - 3; index++) {
    const original = source[index % source.length];
    expanded.push({ ...original, prompt: `${original.prompt} (concept review ${index + 1})` });
  }
  return shuffled(expanded).slice(0, QUIZ_QUESTION_COUNT - 3);
}

/** Exactly 15 questions per phase: three reviewed questions plus a randomized curriculum sample. */
export function getPhaseQuiz(domain: DomainId, phase: PhaseId): QuizQuestion[] {
  return [...QUIZZES[domain][phase], ...supplementalQuestions(domain, phase)];
}

/** Create a 15-question quiz in the learner's chosen format. Mixed mode is balanced across types. */
export function formatPhaseQuiz(questions: QuizQuestion[], mode: QuizMode): FormattedQuizQuestion[] {
  const source = shuffled(questions).slice(0, QUIZ_QUESTION_COUNT);
  if (mode === "mcq") return source.map((question) => ({ ...question, mode }));
  if (mode === "essay") return source.map((question) => ({ ...question, prompt: `In your own words, explain: ${question.prompt}`, options: [] as unknown as QuizQuestion["options"], mode }));
  const toTrueFalse = (question: QuizQuestion): FormattedQuizQuestion => {
    const isTrue = Math.random() >= 0.5;
    // Keep the original question context so the statement can be judged as true/false.
    const statement = `${question.prompt.replace(/[?؟]$/, "")} ${isTrue ? question.answer : question.options.find((option) => option !== question.answer) ?? question.answer}`;
    return { ...question, prompt: `True or false: ${statement}.`, answer: isTrue ? "True" : "False", options: ["True", "False", ""] as unknown as QuizQuestion["options"], mode: "truefalse" };
  };
  if (mode === "truefalse") return source.map(toTrueFalse);
  const count = Math.floor(QUIZ_QUESTION_COUNT / 3);
  const result: FormattedQuizQuestion[] = [
    ...source.slice(0, count).map((question) => ({ ...question, mode: "mcq" as const })),
    ...source.slice(count, count * 2).map(toTrueFalse),
    ...source.slice(count * 2).map((question) => ({ ...question, prompt: `In your own words, explain: ${question.prompt}`, options: [] as unknown as QuizQuestion["options"], mode: "essay" as const })),
  ];
  return shuffled(result);
}
