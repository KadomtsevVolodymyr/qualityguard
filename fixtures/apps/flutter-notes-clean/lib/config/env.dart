enum Flavor { dev, prod }

const Flavor currentFlavor = Flavor.prod;

const localDevBaseUrl = 'http://10.0.2.2:8080';
const apiBaseUrl = 'https://api.notes.example.com';

String get activeBaseUrl => currentFlavor == Flavor.dev ? localDevBaseUrl : apiBaseUrl;
