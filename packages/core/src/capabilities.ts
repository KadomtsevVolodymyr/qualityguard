export interface CapabilityDetector {
  name: string;
  description: string;
  path?: RegExp;
  content?: RegExp;
}

const code = /\.(dart|tsx?|jsx?|vue|svelte|swift|kt|java|py|go|rb|php|cs|rs|html)$/;

export const capabilityDetectors: readonly CapabilityDetector[] = [
  { name: "editableTextInput", description: "Screens or pages with editable text inputs", content: /\b(TextField|TextFormField|CupertinoTextField|TextInput|UITextField|UITextView|EditText|OutlinedTextField|BasicTextField|SecureField)\b|<input\b|<textarea\b/ },
  { name: "validatedForm", description: "Forms with validation or submit handling", content: /\b(Form\s*\(|GlobalKey<FormState>|validator\s*:|onSubmit|handleSubmit|useForm|<form\b|Formik|react-hook-form|zod|yup)/ },
  { name: "userAuthentication", description: "Login, registration or session handling in the app or API", content: /\b(signIn|signInWith|sign_in|login|Login|authenticate|passport|NextAuth|FirebaseAuth|supabase\.auth|jwt|bcrypt|OAuth|AuthProvider)\b/ },
  { name: "socialLogin", description: "Third-party or social sign-in", content: /(GoogleSignIn|google_sign_in|sign_in_with_apple|SignInWithApple|ASAuthorizationAppleID|FacebookLogin|LoginManager|signInWithPopup|GoogleAuthProvider|AppleAuthProvider|oauth2)/i },
  { name: "tokenSession", description: "Access or refresh tokens, cookies or sessions", content: /(refresh_?token|refreshToken|access_?token|accessToken|express-session|cookie-session|Set-Cookie|session_id|sessionStorage|SharedPreferences|flutter_secure_storage|Keychain|EncryptedSharedPreferences)/i },
  { name: "httpClient", description: "Outgoing HTTP or API client calls", content: /\b(?:http\.(?:get|post|put|delete)|dio\.|axios|XMLHttpRequest|URLSession|OkHttp|Retrofit|HttpClient|requests\.(?:get|post)|httpx|reqwest)\b|\b(?:Dio|fetch)\s*\(/ },
  { name: "httpServer", description: "Code that exposes an HTTP API", content: /(express\(\)|app\.(get|post|put|delete|patch)\(|@(Get|Post|Put|Delete|Patch|Controller)\(|FastAPI\(|@app\.(get|post|put|delete)|@router\.|APIRouter|Flask\(|urlpatterns|@RestController|@RequestMapping|MapGet\(|Route::(get|post)|http\.HandleFunc|gin\.Default|fiber\.New)/ },
  { name: "listEndpoints", description: "Collection endpoints that can return many items", content: /(findAll\(|\.find\(\{\}\)|SELECT \* FROM|\.all\(\)|objects\.all|limit|offset|paginate|cursor)/i },
  { name: "graphql", description: "GraphQL schema or client", content: /(graphql|GraphQLSchema|ApolloServer|gql`|type Query\b)/i },
  { name: "grpc", description: "gRPC services or clients", content: /(grpc|\.proto\b|syntax\s*=\s*"proto3")/i },
  { name: "websockets", description: "WebSocket or server-sent event connections", content: /(WebSocket|socket\.io|web_socket_channel|EventSource|SSE|ws:\/\/|wss:\/\/)/ },
  { name: "webhookReceiver", description: "Endpoints receiving third-party webhooks", content: /(webhook|stripe\.webhooks|constructEvent|X-Hub-Signature)/i },
  { name: "webUi", description: "Browser-rendered user interface", path: /\.(tsx|jsx|vue|svelte|html|astro)$/ },
  { name: "serverRendering", description: "Server-side rendering or static generation", content: /(getServerSideProps|getStaticProps|use server|renderToString|nuxt|SvelteKit|\+page\.server|app\/.*\/page\.tsx|hydrate)/ },
  { name: "serviceWorkerPwa", description: "Service worker or web manifest", path: /(service-worker|sw)\.(js|ts)$|manifest\.(webmanifest|json)$/ },
  { name: "mobileApp", description: "iOS or Android application code", path: /(AndroidManifest\.xml|Info\.plist|\.xcodeproj|build\.gradle|pubspec\.yaml)$/ },
  { name: "pushNotifications", description: "Push or local notifications", content: /(firebase_messaging|FirebaseMessaging|UNUserNotificationCenter|onesignal|OneSignal|flutter_local_notifications|expo-notifications|PushNotification|NotificationCompat|registerForRemoteNotifications)/ },
  { name: "deepLinks", description: "Deep links, universal links or app links", content: /(uni_links|app_links|android:scheme|CFBundleURLSchemes|applinks:|associatedDomains|Linking\.(addEventListener|getInitialURL)|onGenerateRoute|go_router|assetlinks|useParams\s*\(|path=["'][^"']*:\w+|createBrowserRouter)/ },
  { name: "runtimePermissions", description: "Runtime permission requests", content: /(permission_handler|requestPermissions?|Permission\.(camera|location|microphone|photos|notification)|NS(Camera|Location|Microphone|PhotoLibrary|Contacts)UsageDescription|uses-permission|requestWhenInUseAuthorization|ActivityCompat)/ },
  { name: "localPersistence", description: "Local database or key-value storage", content: /(sqflite|drift|hive|isar|shared_preferences|SharedPreferences|AsyncStorage|localStorage|indexedDB|CoreData|Room\b|SQLite|realm|MMKV)/i },
  { name: "purchases", description: "In-app purchases or subscriptions", content: /(in_app_purchase|purchases_flutter|RevenueCat|Adapty|StoreKit|SKPaymentQueue|BillingClient|react-native-iap|expo-in-app-purchases|Product\.purchase)/ },
  { name: "paymentProvider", description: "Payment provider integration", content: /(stripe|paypal|braintree|adyen|PaymentIntent|checkout\.session)/i },
  { name: "sqlDatabase", description: "Relational database access", content: /(postgres|pg\.Pool|psycopg|sqlalchemy|mysql|prisma|typeorm|sequelize|knex|SELECT\s.+\sFROM|INSERT INTO|CREATE TABLE|JdbcTemplate|gorm|ActiveRecord|Eloquent)/i },
  { name: "nosqlDatabase", description: "Document or key-value database access", content: /(mongoose|mongodb|MongoClient|firestore|cloud_firestore|redis|ioredis|dynamodb)/i },
  { name: "schemaMigrations", description: "Database migrations", path: /(migrations?\/|alembic|\.sql$|schema\.prisma$|flyway)/i },
  { name: "backgroundJobs", description: "Queues, schedulers or background workers", content: /(bull|bullmq|celery|sidekiq|cron|node-schedule|WorkManager|workmanager|BGTaskScheduler|Hangfire|@Scheduled|rq\.)/i },
  { name: "containers", description: "Container images or compose files", path: /(Dockerfile|docker-compose\.ya?ml|compose\.ya?ml)$/ },
  { name: "kubernetes", description: "Kubernetes manifests or Helm charts", content: /(apiVersion:\s*(apps|v1|batch|networking\.k8s\.io)|kind:\s*(Deployment|StatefulSet|Ingress|Service)\b)/, path: /\.(ya?ml)$/ },
  { name: "ciPipeline", description: "CI/CD pipeline definitions", path: /(\.github\/workflows\/.+\.ya?ml|\.gitlab-ci\.yml|Jenkinsfile|azure-pipelines\.yml|bitrise\.yml|codemagic\.yaml)$/ },
  { name: "analyticsSdk", description: "Analytics or crash reporting SDK", content: /(firebase_analytics|FirebaseAnalytics|Mixpanel|Amplitude|segment|posthog|sentry|Crashlytics|AppsFlyer|Adjust\b)/i },
  { name: "adsSdk", description: "Advertising SDK", content: /(google_mobile_ads|AdMob|GADMobileAds|AppLovin|IronSource|Unity Ads|facebook_audience|react-native-google-mobile-ads|MobileAds)/ },
  { name: "locationData", description: "Location access", content: /(geolocator|CLLocationManager|FusedLocationProvider|navigator\.geolocation|react-native-geolocation|location_permission|ACCESS_FINE_LOCATION)/ },
  { name: "cameraOrMedia", description: "Camera, microphone or photo library access", content: /(image_picker|camera\b|AVCaptureSession|PHPhotoLibrary|MediaRecorder|getUserMedia|expo-camera|expo-image-picker)/ },
  { name: "fileUpload", description: "File upload handling", content: /(multipart|multer|FormData|UploadFile|file_picker|MultipartFile|upload)/i },
  { name: "webViewContent", description: "Embedded web content", content: /(webview_flutter|WebView|WKWebView|SFSafariViewController|flutter_inappwebview|react-native-webview)/ },
  { name: "localization", description: "Existing localization resources", content: /(flutter_localizations|intl:|AppLocalizations|i18next|react-intl|vue-i18n|NSLocalizedString|getString\(R\.string|Localizable\.strings|\.arb\b)/ },
  { name: "darkModeSupport", description: "Dark theme support", content: /(darkTheme|ThemeMode\.|prefers-color-scheme|UIUserInterfaceStyle|isSystemInDarkTheme|useColorScheme|@media\s*\(prefers-color-scheme)/ },
  { name: "aiProvider", description: "Calls to an AI model provider", content: /(openai|anthropic|gemini|generative-?ai|langchain|ollama|mistral|bedrock|vertexai)/i },
  { name: "backendAsAService", description: "Firebase, Supabase, Appwrite or Amplify", content: /(firebase|supabase|appwrite|amplify)/i },
  { name: "automatedTests", description: "Existing automated tests", path: /(_test\.dart|\.test\.(tsx?|jsx?)|\.spec\.(tsx?|jsx?)|test_.*\.py|_test\.go|Tests?\.(swift|kt|java)|tests?\/)/ },
  { name: "structuredLogging", description: "Logging calls", content: /(console\.(log|error|warn)|logger\.|logging\.|log\.(info|error)|Log\.(d|e|i)|debugPrint|print\()/ },
  { name: "userGeneratedContent", description: "User posts, comments, uploads or chat", content: /(comments?|chat|message|post|review|upload)s?\b.*(create|send|submit)/i },
  { name: "multiTenant", description: "Tenant or organization scoping", content: /(tenant_?id|tenantId|organization_?id|orgId|workspace_?id)/i }
] as const;

export interface TechnologyDetector {
  technology: string;
  path?: RegExp;
  content?: RegExp;
}

export const technologyDetectors: readonly TechnologyDetector[] = [
  { technology: "github-actions", path: /(^|\/)\.github\/workflows\/[^/]+\.ya?ml$/ },
  { technology: "gitlab-ci", path: /(^|\/)\.gitlab-ci\.ya?ml$/ },
  { technology: "terraform", path: /\.tf$/ },
  { technology: "kubernetes", path: /\.ya?ml$/, content: /(apiVersion:\s*(apps\/v1|v1|batch\/v1|networking\.k8s\.io\/v1)[\s\S]{0,200}kind:\s*(Deployment|StatefulSet|DaemonSet|Ingress|Service|CronJob|Job|Pod)\b)/ },
  { technology: "postgresql", content: /(\bpg\b|from ['"]pg['"]|require\(['"]pg['"]\)|psycopg|postgres(ql)?:\/\/|asyncpg|node-postgres|pgx\b|CREATE EXTENSION|SERIAL PRIMARY KEY|\bJSONB\b)/ },
  { technology: "mysql", content: /(mysql2?|pymysql|mysqlclient|mysql:\/\/|AUTO_INCREMENT|ENGINE=InnoDB)/i },
  { technology: "mongodb", content: /(mongoose|mongodb(\+srv)?:\/\/|pymongo|MongoClient)/ },
  { technology: "redis", content: /(\bioredis\b|from ['"]redis['"]|require\(['"]redis['"]\)|redis:\/\/|redis-py|import redis)/ },
  { technology: "sqlite", content: /(sqlite3?|sqflite|\bdrift\b|better-sqlite3|\.sqlite\b)/i },
  { technology: "firestore", content: /(cloud_firestore|FirebaseFirestore|firebase\/firestore|getFirestore|firestore\.googleapis)/ },
  { technology: "graphql", content: /(graphql|GraphQLSchema|ApolloServer|gql`|type Query\b)/i },
  { technology: "grpc", content: /(@grpc\/|grpc\.|\.proto\b|syntax\s*=\s*"proto3")/ },
  { technology: "websocket", content: /(WebSocket|socket\.io|web_socket_channel|new ws\.|require\(['"]ws['"]\)|from ['"]ws['"])/ }
];

export const capabilityNames: ReadonlySet<string> = new Set(capabilityDetectors.map((d) => d.name));
export const detectableByCode = code;
