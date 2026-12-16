import React, {useState} from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {COLORS} from '../theme';

/* ============================================================
   EnvHelp: "What is a .env?" for people who have never seen one.

   Opens a card with a plain explanation, the steps to find the
   values a project needs, an example, and two shortcuts: open
   ChatGPT with a ready-made question about the user's own
   repository, or copy that question to paste into any assistant.
   ============================================================ */

type Props = {
  /* The repository the user is deploying, to make the AI prompt specific. */
  repository?: string;
};

export const buildEnvPrompt = (repository?: string) =>
  [
    repository
      ? `I am deploying this repository: ${repository}.`
      : 'I am deploying a small web app from a Git repository.',
    'Please read its README and code and tell me:',
    '1. Which environment variables (.env values) it needs to run, one per line in KEY=value form.',
    '2. For each one, what it is for and where I get the value (for example a database URL, an API key, a secret).',
    '3. Which ones are optional and what happens if I leave them out.',
    'Keep it short and plain. I am a beginner. Do not invent variable names that are not in the project.',
  ].join('\n');

const openChatGPT = async (prompt: string) => {
  const url = `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open the browser', 'Copy the question instead and paste it into any AI assistant.');
  }
};

/* The app has no clipboard module, so the system share sheet does the
   job: pick "Copy" there, or send it straight to any assistant app. */
const sharePrompt = async (prompt: string) => {
  try {
    await Share.share({message: prompt});
  } catch {
    Alert.alert('The question', prompt);
  }
};

const EnvHelp = ({repository}: Props) => {
  const [open, setOpen] = useState(false);
  const prompt = buildEnvPrompt(repository);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.trigger, pressed && styles.pressed]}>
        <View style={styles.triggerIcon}>
          <Text style={styles.triggerIconText}>?</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.triggerTitle}>What is a .env file?</Text>
          <Text style={styles.triggerText}>
            Not sure what to put here? Tap for a plain explanation and a ready
            question for an AI assistant.
          </Text>
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.card} onPress={() => undefined}>
            <Text style={styles.title}>Environment variables (.env)</Text>

            <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.text}>
                A .env file is a small list of settings an app reads when it
                starts. Each line is a name, an equals sign and a value. Apps
                keep passwords, database addresses and API keys here instead
                of inside the code, so the code can be shared without giving
                the secrets away.
              </Text>

              <Text style={styles.heading}>Do I need it?</Text>
              <Text style={styles.text}>
                Only if your app needs one. A plain website or a simple Node
                or Python app usually runs with nothing here. If the project
                has a file called .env.example, .env.sample or mentions
                "environment variables" in its README, it needs some.
              </Text>

              <Text style={styles.heading}>How to fill it</Text>
              {[
                'Open the repository and look for .env.example or .env.sample. It lists every name the app expects.',
                'Copy those lines here, one per line, and replace the placeholder values with your real ones.',
                'Values like a database URL or an API key come from the service you signed up for (for example MongoDB Atlas or Stripe).',
                'PORT is set for you by SpareShare. You do not need to add it.',
                'Not sure? Ask an AI assistant with the button below. It reads the project and lists what it needs.',
              ].map((step, index) => (
                <View key={index} style={styles.step}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{step}</Text>
                </View>
              ))}

              <View style={styles.example}>
                <Text style={styles.exampleLabel}>EXAMPLE</Text>
                <Text style={styles.exampleText}>
                  {'DATABASE_URL=mongodb+srv://user:pass@cluster.mongodb.net/app\nJWT_SECRET=change-me-to-a-long-random-string\nNODE_ENV=production'}
                </Text>
              </View>

              <Text style={styles.heading}>Good to know</Text>
              <Text style={styles.text}>
                Values are stored encrypted and cannot be read back, only
                replaced. Never paste secrets into a public chat or a GitHub
                issue.
              </Text>
            </ScrollView>

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => openChatGPT(prompt)}
                style={({pressed}) => [styles.primary, pressed && styles.pressed]}>
                <Text style={styles.primaryText}>Ask ChatGPT what this project needs</Text>
              </Pressable>
              <View style={styles.actionRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => sharePrompt(prompt)}
                  style={({pressed}) => [styles.ghost, pressed && styles.pressed]}>
                  <Text style={styles.ghostText}>Share or copy the question</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setOpen(false)}
                  style={({pressed}) => [styles.ghost, pressed && styles.pressed]}>
                  <Text style={styles.ghostText}>Close</Text>
                </Pressable>
              </View>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

export default EnvHelp;

const styles = StyleSheet.create({
  flex: {flex: 1},
  pressed: {opacity: 0.7},
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.mist,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  triggerIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.teal,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  triggerIconText: {color: '#FFFFFF', fontWeight: '800', fontSize: 16},
  triggerTitle: {fontSize: 14, fontWeight: '800', color: COLORS.ink},
  triggerText: {fontSize: 12.5, lineHeight: 17, color: COLORS.muted, marginTop: 2},

  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 36, 44, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, maxHeight: '88%'},
  scroll: {flexGrow: 0},
  title: {fontSize: 19, fontWeight: '800', color: COLORS.ink, marginBottom: 8},
  heading: {fontSize: 14, fontWeight: '800', color: COLORS.teal, marginTop: 12, marginBottom: 4},
  text: {fontSize: 14.5, lineHeight: 21, color: COLORS.ink},
  step: {flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8},
  stepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.mist,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    marginTop: 1,
  },
  stepNumberText: {fontSize: 12, fontWeight: '800', color: COLORS.teal},
  stepText: {flex: 1, fontSize: 14, lineHeight: 20, color: COLORS.ink},
  example: {marginTop: 10, backgroundColor: '#0E3A47', borderRadius: 12, padding: 12},
  exampleLabel: {fontSize: 10, fontWeight: '800', letterSpacing: 1.2, color: '#8FDCCD', marginBottom: 6},
  exampleText: {fontFamily: 'monospace', fontSize: 12, lineHeight: 18, color: '#F2FBFA'},
  actions: {marginTop: 12},
  primary: {backgroundColor: COLORS.teal, borderRadius: 12, paddingVertical: 12, alignItems: 'center'},
  primaryText: {color: '#FFFFFF', fontWeight: '800', fontSize: 14},
  actionRow: {flexDirection: 'row', justifyContent: 'space-between', marginTop: 4},
  ghost: {paddingVertical: 10, paddingHorizontal: 6},
  ghostText: {color: COLORS.teal, fontWeight: '700', fontSize: 14},
});
