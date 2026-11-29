// Fixed UI text for the parent-facing safety screens, translated in code (deterministic, works offline).
// Dynamic text (red flags, scenario lines) is translated by T7 `localize`: on device for es/de/fr/ja,
// cloud with redacted text for Hindi (Gemini Nano doesn't support it).
export type UiLang = 'en' | 'hi' | 'es' | 'de' | 'fr' | 'ja';
export interface UiStrings {
  pauseTitle: string; q1: string; q2: string; q3: string; call: (name: string) => string; callFamily: string; leave: string; verify: string;
  continueWait: string; continueNow: string; checking: string; footer: string; scamWarning: string; fakeAlert: string; closeTab: (key: string) => string;
  closeForMe: string; iClosed: string; translated: string;
}
export const UI: Record<UiLang, UiStrings> = {
  en: {
    pauseTitle: 'Pause. This could be a scam.', q1: 'Is someone on the phone telling you to do this?', q2: "Were you told it's urgent or secret?", q3: 'Did a message ask you to pay or share a code?',
    call: (n) => `Call ${n}`, callFamily: 'Call family', leave: 'Leave this page', verify: 'Verify this site', continueWait: 'Continue anyway (wait 10 s)', continueNow: 'Continue anyway',
    checking: 'Checking this page on your computer…', footer: 'Kin Guard by AskKin · nothing on this page was sent anywhere', scamWarning: 'Scam warning',
    fakeAlert: 'This is a fake alert. You did nothing wrong.', closeTab: (k) => `Close this tab: press ${k} + W. Don’t call the number.`, closeForMe: 'Close this tab for me', iClosed: 'I closed it', translated: 'Translated',
  },
  hi: {
    pauseTitle: 'रुकिए। यह धोखा हो सकता है।', q1: 'क्या कोई फ़ोन पर आपसे यह करने को कह रहा है?', q2: 'क्या आपसे कहा गया कि यह ज़रूरी या गुप्त है?', q3: 'क्या किसी संदेश ने पैसे या कोड माँगा?',
    call: (n) => `${n} को फ़ोन करें`, callFamily: 'परिवार को फ़ोन करें', leave: 'यह पेज छोड़ें', verify: 'यह साइट जाँचें', continueWait: 'फिर भी जारी रखें (10 सेकंड रुकें)', continueNow: 'फिर भी जारी रखें',
    checking: 'आपके कंप्यूटर पर यह पेज जाँचा जा रहा है…', footer: 'AskKin का Kin Guard · इस पेज से कुछ भी कहीं नहीं भेजा गया', scamWarning: 'धोखे की चेतावनी',
    fakeAlert: 'यह नकली चेतावनी है। आपने कुछ गलत नहीं किया।', closeTab: (k) => `यह टैब बंद करें: ${k} + W दबाएँ। दिए गए नंबर पर फ़ोन न करें।`, closeForMe: 'मेरे लिए यह टैब बंद करें', iClosed: 'मैंने बंद कर दिया', translated: 'अनुवादित',
  },
  es: {
    pauseTitle: 'Pausa. Esto podría ser una estafa.', q1: '¿Alguien al teléfono le pide que haga esto?', q2: '¿Le dijeron que es urgente o secreto?', q3: '¿Un mensaje le pidió pagar o compartir un código?',
    call: (n) => `Llamar a ${n}`, callFamily: 'Llamar a la familia', leave: 'Salir de esta página', verify: 'Verificar este sitio', continueWait: 'Continuar de todos modos (espere 10 s)', continueNow: 'Continuar de todos modos',
    checking: 'Revisando esta página en su ordenador…', footer: 'Kin Guard de AskKin · nada de esta página se envió a ningún sitio', scamWarning: 'Aviso de estafa',
    fakeAlert: 'Es una alerta falsa. Usted no hizo nada mal.', closeTab: (k) => `Cierre esta pestaña: pulse ${k} + W. No llame al número.`, closeForMe: 'Cerrar esta pestaña por mí', iClosed: 'Ya la cerré', translated: 'Traducido',
  },
  de: {
    pauseTitle: 'Stopp. Das könnte Betrug sein.', q1: 'Sagt Ihnen jemand am Telefon, dass Sie das tun sollen?', q2: 'Hat man Ihnen gesagt, es sei dringend oder geheim?', q3: 'Hat eine Nachricht Sie gebeten, zu zahlen oder einen Code zu teilen?',
    call: (n) => `${n} anrufen`, callFamily: 'Familie anrufen', leave: 'Diese Seite verlassen', verify: 'Diese Seite prüfen', continueWait: 'Trotzdem fortfahren (10 s warten)', continueNow: 'Trotzdem fortfahren',
    checking: 'Diese Seite wird auf Ihrem Computer geprüft…', footer: 'Kin Guard von AskKin · nichts von dieser Seite wurde gesendet', scamWarning: 'Betrugswarnung',
    fakeAlert: 'Das ist eine gefälschte Warnung. Sie haben nichts falsch gemacht.', closeTab: (k) => `Schließen Sie diesen Tab: ${k} + W drücken. Rufen Sie die Nummer nicht an.`, closeForMe: 'Tab für mich schließen', iClosed: 'Ich habe ihn geschlossen', translated: 'Übersetzt',
  },
  fr: {
    pauseTitle: 'Pause. Ceci pourrait être une arnaque.', q1: 'Quelqu’un au téléphone vous demande-t-il de faire ceci ?', q2: 'Vous a-t-on dit que c’était urgent ou secret ?', q3: 'Un message vous a-t-il demandé de payer ou de partager un code ?',
    call: (n) => `Appeler ${n}`, callFamily: 'Appeler la famille', leave: 'Quitter cette page', verify: 'Vérifier ce site', continueWait: 'Continuer quand même (attendre 10 s)', continueNow: 'Continuer quand même',
    checking: 'Vérification de cette page sur votre ordinateur…', footer: 'Kin Guard par AskKin · rien de cette page n’a été envoyé', scamWarning: 'Alerte arnaque',
    fakeAlert: 'C’est une fausse alerte. Vous n’avez rien fait de mal.', closeTab: (k) => `Fermez cet onglet : appuyez sur ${k} + W. N’appelez pas le numéro.`, closeForMe: 'Fermer cet onglet pour moi', iClosed: 'Je l’ai fermé', translated: 'Traduit',
  },
  ja: {
    pauseTitle: '待ってください。詐欺の可能性があります。', q1: '電話で誰かにこうするよう言われていますか？', q2: '急ぎ、または秘密だと言われましたか？', q3: 'メッセージで支払いやコードの共有を求められましたか？',
    call: (n) => `${n}に電話`, callFamily: '家族に電話', leave: 'このページを離れる', verify: 'このサイトを確認', continueWait: 'それでも続ける（10秒お待ちください）', continueNow: 'それでも続ける',
    checking: 'このパソコンでページを確認しています…', footer: 'AskKinのKin Guard・このページの内容はどこにも送信されていません', scamWarning: '詐欺の警告',
    fakeAlert: 'これは偽の警告です。あなたは何も悪くありません。', closeTab: (k) => `このタブを閉じてください：${k} + W を押します。番号には電話しないでください。`, closeForMe: 'このタブを閉じる', iClosed: '閉じました', translated: '翻訳',
  },
};
export const uiFor = (l: string): UiStrings => UI[(l in UI ? l : 'en') as UiLang];
