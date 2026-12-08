// Polish: the source dictionary. en.ts and es.ts must have exactly this shape (checked by TypeScript).
// Values with parameters are functions, so plurals and word order stay correct in every language.

/** Polish plural: 1 zadanie, 2–4 zadania, 5+ zadań (12–14 too). */
function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const last = n % 10;
  const lastTwo = n % 100;
  return last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}

export const pl = {
  common: {
    close: 'Zamknij',
    closeDialog: 'Zamknij okno',
    cancel: 'Anuluj',
    back: 'Wróć',
    retry: 'Spróbuj ponownie',
    refresh: 'Odśwież',
  },

  login: {
    heroLine1: 'Ogarnij',
    heroLine2: 'swój dzień',
    heroSubtitle: 'Lista zadań zawsze pod ręką — na ekranie głównym i w aplikacji.',
    title: 'Zaloguj się',
    signInWith: (provider: string) => `Zaloguj przez ${provider}`,
    linkLater: 'Pozostałe konta możesz dołączyć później w Ustawieniach → Połączone konta.',
    demoNote: 'Tryb demonstracyjny: konta i sesje powstają tylko na tym urządzeniu, bez kontaktu z serwerem ani dostawcą.',
    signUpTitle: 'Załóż konto',
    emailLabel: 'Adres e-mail',
    emailPlaceholder: 'ty@example.com',
    passwordLabel: 'Hasło',
    nameLabel: 'Jak się do Ciebie zwracać? (opcjonalnie)',
    passwordHint: (min: number) => `Co najmniej ${min} znaków. Najłatwiej zapamiętać kilka słów ze spacjami.`,
    showPassword: 'Pokaż hasło',
    hidePassword: 'Ukryj hasło',
    signIn: 'Zaloguj się',
    signUp: 'Załóż konto',
    toSignUp: 'Nie masz konta? Załóż je',
    toSignIn: 'Masz już konto? Zaloguj się',
    forgotPassword: 'Nie pamiętasz hasła?',
    or: 'lub',
  },

  tasks: {
    greeting: (name: string) => `Cześć, ${name} 👋`,
    guest: 'gościu',
    title: 'Twoje zadania',
    openMenu: 'Otwórz menu',
    progress: 'Postęp',
    progressValue: (done: number, total: number) => `${done} z ${total} zrobione`,
    loading: 'Wczytywanie zadań',
    loadFailed: 'Nie udało się wczytać zadań',
    emptyTitle: 'Czysto! ✨',
    emptyBody: 'Dodaj pierwsze zadanie w polu powyżej.',
    clearDone: 'Wyczyść zrobione',
    clearAll: 'Wyczyść listę',
    confirmClearAllTitle: 'Wyczyścić listę?',
    confirmClearDoneTitle: 'Usunąć zrobione?',
    confirmClearAllMessage: (n: number) =>
      `Usuniesz ${n} ${plural(n, 'zadanie', 'zadania', 'zadań')}. Tego nie da się cofnąć.`,
    confirmClearDoneMessage: (n: number) =>
      `Usuniesz ${n} ${plural(n, 'ukończone zadanie', 'ukończone zadania', 'ukończonych zadań')}.`,
    confirmClearAll: 'Wyczyść wszystko',
    confirmClearDone: 'Usuń zrobione',
  },

  taskItem: {
    check: (name: string) => `Odhacz: ${name}`,
    uncheck: (name: string) => `Odznacz: ${name}`,
    edit: (name: string) => `Edytuj zadanie: ${name}`,
    editHint: 'Otwiera okno edycji',
    moveUp: (name: string) => `Przesuń wyżej: ${name}`,
    moveDown: (name: string) => `Przesuń niżej: ${name}`,
    actionEdit: 'Edytuj',
    actionUp: 'Przesuń wyżej',
    actionDown: 'Przesuń niżej',
  },

  addTask: {
    placeholder: 'Dodaj zadanie…',
    inputLabel: 'Nazwa nowego zadania',
    button: 'Dodaj zadanie',
  },

  editTask: {
    title: 'Edytuj zadanie',
    nameLabel: 'Nazwa',
    nameInput: 'Nazwa zadania',
    lengthHint: (min: number, max: number) => `${min}–${max} znaków`,
    done: 'Zrobione',
    save: 'Zapisz',
    delete: 'Usuń zadanie',
  },

  quickAdd: {
    title: 'Nowe zadanie',
    placeholder: 'Co trzeba zrobić?',
    counter: (length: number, max: number) => `${length}/${max} · Enter dodaje i czyści pole`,
    addAndClose: 'Dodaj i zamknij',
    addAnother: 'Dodaj kolejne',
    added: 'Dodane:',
  },

  menu: {
    title: 'Menu',
    signedInAs: 'Zalogowano jako',
    theme: 'Motyw',
    language: 'Język',
    settings: 'Ustawienia',
    signOut: 'Wyloguj się',
  },

  theme: {
    names: { system: 'Systemowy', light: 'Jasny', dark: 'Ciemny', contrast: 'Wysoki kontrast' },
    option: (name: string) => `Motyw: ${name}`,
  },

  language: {
    system: 'Systemowy',
    option: (name: string) => `Język: ${name}`,
  },

  settings: {
    title: 'Ustawienia',
    appearance: 'Wygląd',
    appearanceDescription: 'Układ 60/30/10: tło, pasy i akcent.',
    language: 'Język',
    languageDescription: 'Systemowy: język telefonu, jeśli aplikacja go zna (inaczej angielski).',
    accessibility: 'Dostępność',
    textSize: 'Rozmiar tekstu',
    textNormal: 'Normalny',
    textLarge: 'Duży',
    textLargest: 'Bardzo duży',
    reduceMotion: 'Ogranicz animacje',
    reduceMotionDescription: 'Wyłącza przejścia i efekty wciśnięcia.',
    haptics: 'Wibracje',
    hapticsDescription: 'Krótka wibracja po odhaczeniu zadania.',
    linkedAccounts: 'Połączone konta',
    linkedAccountsDescription: 'Dołącz kolejne konta, by logować się dowolnym z nich.',
    recovery: 'Odzyskiwanie hasła',
    recoveryDescription: 'Otrzymasz link na e-mail lub kod SMS.',
    account: 'Konto',
    signedInAs: (name: string) => `Zalogowano jako ${name}`,
  },

  linkedAccounts: {
    linked: (provider: string) => `Połączono konto ${provider}.`,
    unlinked: (provider: string) => `Odłączono konto ${provider}.`,
    connected: 'Połączone',
    notConnected: 'Niepołączone',
    unlink: 'Odłącz',
    link: 'Połącz',
    onlyMethodHint: 'To jedyna metoda logowania, nie można jej odłączyć',
    password: 'E-mail i hasło',
  },

  recovery: {
    channel: 'Sposób odzyskania hasła',
    email: 'E-mail',
    phone: 'Telefon',
    emailPlaceholder: 'ty@example.com',
    phonePlaceholder: '+48 600 700 800',
    emailLabel: 'Adres e-mail',
    phoneLabel: 'Numer telefonu',
    sendLink: 'Wyślij link',
    sendSms: 'Wyślij kod SMS',
    soonTitle: 'Wkrótce dostępne',
    soonBody: 'Odzyskiwanie hasła nie jest jeszcze obsługiwane przez serwer. Nic nie zostało wysłane.',
  },

  widgetSection: {
    title: 'Widget na ekranie głównym',
    description: 'Odhaczaj zadania bez otwierania aplikacji; przycisk + otwiera szybkie dodawanie.',
    add: 'Dodaj widget',
    confirm: 'Potwierdź dodanie widgetu w oknie launchera.',
    unsupported: 'Ten launcher nie pozwala dodać widgetu z aplikacji. Przytrzymaj ekran główny → Widżety → Widget Tasker.',
  },

  mfa: {
    title: 'Weryfikacja dwuetapowa',
    description:
      'Opcjonalna. Po zalogowaniu przez Google, Microsoft lub GitHub aplikacja poprosi jeszcze o kod z aplikacji uwierzytelniającej.',
    statusOn: 'Włączona',
    statusOff: 'Wyłączona',
    recoveryLeft: (n: number) => `Zostało ${n} ${plural(n, 'kod zapasowy', 'kody zapasowe', 'kodów zapasowych')}.`,
    enable: 'Włącz weryfikację dwuetapową',
    disable: 'Wyłącz',
    newCodes: 'Nowe kody zapasowe',
    setupTitle: 'Włącz weryfikację',
    step1Title: '1. Dodaj konto w aplikacji uwierzytelniającej',
    step1Body: 'Na przykład Google Authenticator, Microsoft Authenticator, Aegis albo 1Password.',
    openApp: 'Otwórz w aplikacji uwierzytelniającej',
    noApp: 'Nie znaleziono aplikacji uwierzytelniającej. Zainstaluj ją albo wpisz klucz ręcznie.',
    qrHint: 'Na innym urządzeniu zeskanuj kod QR:',
    qrLabel: 'Kod QR do aplikacji uwierzytelniającej',
    manualKey: 'Klucz do wpisania ręcznie',
    step2Title: '2. Wpisz kod z aplikacji',
    step2Body: 'Aplikacja pokazuje nowy 6-cyfrowy kod co 30 sekund.',
    codeLabel: 'Kod weryfikacyjny',
    confirm: 'Potwierdź i włącz',
    codesTitle: 'Kody zapasowe',
    codesBody:
      'Zapisz je w bezpiecznym miejscu. Każdy kod działa raz, gdy nie masz dostępu do aplikacji uwierzytelniającej. Nie pokażemy ich ponownie.',
    share: 'Zapisz lub udostępnij',
    shareMessage: (codes: string) => `Widget Tasker — kody zapasowe (każdy działa raz):\n${codes}`,
    done: 'Zapisałem kody',
    enabledNotice: 'Weryfikacja dwuetapowa jest włączona.',
    disabledNotice: 'Weryfikacja dwuetapowa jest wyłączona.',
    disableTitle: 'Wyłącz weryfikację',
    disableBody: 'Potwierdź kodem z aplikacji uwierzytelniającej albo kodem zapasowym.',
    disableConfirm: 'Wyłącz weryfikację',
    regenerateTitle: 'Nowe kody zapasowe',
    regenerateBody: 'Dotychczasowe kody przestaną działać. Potwierdź kodem z aplikacji uwierzytelniającej.',
    regenerateConfirm: 'Utwórz nowe kody',
    verifyTitle: 'Potwierdź, że to Ty',
    verifyBody: 'Wpisz 6-cyfrowy kod z aplikacji uwierzytelniającej.',
    verifyRecoveryBody: 'Wpisz jeden z kodów zapasowych. Po użyciu przestanie działać.',
    verify: 'Zweryfikuj',
    useRecovery: 'Nie mam telefonu — użyj kodu zapasowego',
    useApp: 'Użyj kodu z aplikacji',
    recoveryLabel: 'Kod zapasowy',
    backToSignIn: 'Wróć do logowania',
  },

  offline: {
    title: 'Brak połączenia',
    body: 'Lista zadań jest dostępna przez sieć Tailscale. Włącz Tailscale na tym urządzeniu i spróbuj ponownie.',
    banner: 'Brak połączenia z Tailscale — widzisz ostatni zapisany stan listy.',
  },

  validation: {
    nameTooShort: (min: number) => `Nazwa musi mieć co najmniej ${min} ${plural(min, 'znak', 'znaki', 'znaków')}.`,
    nameTooLong: (max: number) => `Nazwa może mieć najwyżej ${max} ${plural(max, 'znak', 'znaki', 'znaków')}.`,
    emailRequired: 'Podaj adres e-mail.',
    phoneRequired: 'Podaj numer telefonu.',
    emailInvalid: 'To nie wygląda na poprawny adres e-mail.',
    phoneInvalid: 'Podaj numer w formacie +48 600 700 800.',
    mfaCodeFormat: 'Kod ma 6 cyfr.',
    recoveryCodeFormat: 'Kod zapasowy wygląda tak: abcd-2345.',
    passwordRequired: 'Podaj hasło.',
    passwordTooShort: (min: number) => `Hasło musi mieć co najmniej ${min} ${plural(min, 'znak', 'znaki', 'znaków')}.`,
    passwordTooLong: (max: number) => `Hasło może mieć najwyżej ${max} ${plural(max, 'znak', 'znaki', 'znaków')}.`,
    passwordIsEmail: 'Hasło nie może być Twoim adresem e-mail.',
  },

  errors: {
    generic: 'Coś poszło nie tak. Spróbuj ponownie.',
    network: 'Brak połączenia z serwerem. Połącz się z Tailscale i spróbuj ponownie.',
    signInFailed: 'Logowanie nie powiodło się.',
    notSignedIn: 'Najpierw się zaloguj.',
    lastProvider: 'To jedyna metoda logowania — nie można jej odłączyć.',
    providerNotConfigured: (provider: string, variable: string) =>
      `Logowanie przez ${provider} nie jest skonfigurowane (brak ${variable}).`,
    taskNotFound: 'Nie znaleziono zadania.',
    mfaInvalidCode: 'Nieprawidłowy kod. Sprawdź, czy czas w telefonie ustawia się automatycznie.',
    mfaChallengeExpired: 'Czas na wpisanie kodu minął. Zaloguj się ponownie.',
    mfaTooManyAttempts: 'Za dużo nieudanych prób. Zaloguj się ponownie.',
    mfaSetupExpired: 'Konfiguracja wygasła. Zacznij od nowa.',
    mfaAlreadyEnabled: 'Weryfikacja dwuetapowa jest już włączona.',
    invalidCredentials: 'Nieprawidłowy e-mail lub hasło.',
    passwordSignInUnavailable: 'Serwer nie obsługuje jeszcze logowania e-mailem i hasłem. Użyj Google, Microsoft lub GitHub.',
    emailTaken: 'Konto z tym adresem już istnieje. Zaloguj się.',
    tooManySignInAttempts: 'Za dużo nieudanych prób. Spróbuj ponownie za kilka minut.',
  },

  widget: {
    title: 'Twoje zadania',
    progress: (done: number, total: number) => (total === 0 ? 'Brak zadań' : `${done} z ${total} zrobione`),
    offline: 'offline',
    openApp: 'Otwórz aplikację',
    refresh: 'Odśwież listę',
    add: 'Dodaj zadanie',
    emptyTitle: 'Czysto! ✨',
    emptyBody: 'Dotknij +, aby dodać zadanie',
    signedOutTitle: 'Zaloguj się',
    signedOutBody: 'Dotknij, aby otworzyć aplikację',
    signedOutLabel: 'Zaloguj się w aplikacji',
  },
};

export type Dictionary = typeof pl;
