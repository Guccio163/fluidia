import { router } from 'expo-router';
import { Linking, ScrollView, StyleSheet, Text } from 'react-native';
import { Header, RoundButton, Screen } from '../components/ui';
import { CONTACT_EMAIL, ISSUES_URL } from '../config';
import { useLanguage, useStrings } from '../lib/i18n';
import { color, font } from '../theme';

const DATE = '31.12.2026';

const POLICY: Record<'pl' | 'en', [title: string, text: string][]> = {
  pl: [
    ['Kto odpowiada za dane', 'Fluidia to gra niezależnego twórcy. Kontakt w sprawie danych znajdziesz na dole tej strony.'],
    ['Co zapisujemy', 'Gdy logujesz się przez Google, usługa Firebase (Google) zapisuje identyfikator konta, adres e-mail, nazwę i adres zdjęcia profilowego oraz daty logowania. W bazie gry zapisujemy numer poziomu, dzień, czas i serię ostatniego rozwiązanego wyzwania oraz daty ostatnich zapisów, a jeśli ustawisz nick, także ten nick. Nie dostajemy Twojego hasła do Google.'],
    ['Co widzą inni gracze', 'Jeśli ustawisz nick, zalogowani gracze zobaczą w rankingach Twój nick, poziom oraz dzień, czas i serię ostatniego rozwiązanego wyzwania. Aplikacja pobiera wtedy także losowy identyfikator Twojego konta w grze i datę zapisu. Nigdy nie pokazujemy adresu e-mail. Nick możesz w każdej chwili usunąć na ekranie rankingu.'],
    ['Co zostaje na urządzeniu', 'Postęp, wyniki wyzwań, dopasowanie trudności, ustawienia i pobrane poziomy są zapisane na Twoim urządzeniu. Gdy grasz jako gość, nic nie trafia do naszej bazy.'],
    ['Po co', 'Dane służą tylko do logowania, przenoszenia postępu między urządzeniami i rankingu. Nie ma reklam ani narzędzi analitycznych i nie sprzedajemy danych.'],
    ['Kto jeszcze przetwarza dane', 'Google (Firebase) obsługuje logowanie i bazę danych. GitHub udostępnia stronę gry i pliki z poziomami, więc może zapisać Twój adres IP. Firmy te mogą przetwarzać dane poza Europejskim Obszarem Gospodarczym, zgodnie ze swoimi zasadami.'],
    ['Jak długo', 'Dane konta trzymamy, dopóki go nie usuniesz. Zrobisz to w grze: Ustawienia, Usuń konto. Usuwa to konto w grze i postęp, a nie Twoje konto Google.'],
    ['Twoje prawa', 'Możesz poprosić o dostęp do danych, ich poprawienie, usunięcie lub przeniesienie, a także złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych.'],
  ],
  en: [
    ['Who is responsible', 'Fluidia is made by an independent developer. You will find the contact for data questions at the bottom of this page.'],
    ['What we store', 'When you sign in with Google, the Firebase service (Google) stores your account ID, email address, name, profile picture address and sign-in dates. The game database stores your level number, the day, time and streak of the last challenge you solved, and the dates of the last saves, and your nickname if you set one. We never receive your Google password.'],
    ['What other players see', 'If you set a nickname, signed-in players see your nickname, level, and the day, time and streak of the last challenge you solved in the rankings. The app then also downloads the random ID of your game account and the save date. We never show your email address. You can remove your nickname on the ranking screen at any time.'],
    ['What stays on your device', 'Progress, challenge results, difficulty matching, settings and downloaded levels are saved on your device. When you play as a guest, nothing is sent to our database.'],
    ['Why', 'The data is used only to sign you in, carry your progress between devices and show the ranking. There are no ads or analytics tools, and we do not sell data.'],
    ['Who else processes data', 'Google (Firebase) provides sign-in and the database. GitHub hosts the game page and level files, so it may log your IP address. These companies may process data outside the European Economic Area under their own terms.'],
    ['How long', 'We keep account data until you delete the account. You can do it in the game: Settings, Delete account. This removes your game account and progress, not your Google account.'],
    ['Your rights', 'You can ask to access, correct, delete or move your data, and complain to your data protection authority.'],
  ],
};

export default function Privacy() {
  const t = useStrings();
  const language = useLanguage();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const contact = CONTACT_EMAIL || ISSUES_URL;
  return (
    <Screen>
      <Header title={t.privacy} left={<RoundButton icon="back" label={t.back} onPress={back} />} />
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.text}>{language === 'pl' ? 'Obowiązuje od' : 'Effective from'} {DATE}</Text>
        {POLICY[language].map(([title, text]) => (
          <Text key={title} style={styles.text}>
            <Text style={styles.title}>{title}{'\n'}</Text>
            {text}
          </Text>
        ))}
        <Text style={styles.text}>
          <Text style={styles.title}>{language === 'pl' ? 'Kontakt' : 'Contact'}{'\n'}</Text>
          <Text accessibilityRole="link" style={{ textDecorationLine: 'underline' }}
            onPress={() => Linking.openURL(CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}` : ISSUES_URL)}>{contact}</Text>
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 40, gap: 18, maxWidth: 620, width: '100%', alignSelf: 'center' },
  title: { fontFamily: font.bold, fontSize: 19, lineHeight: 28, color: color.text },
  text: { fontFamily: font.regular, fontSize: 16, lineHeight: 24, color: '#CFC7EC' },
});
