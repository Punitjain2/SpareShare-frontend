import React, {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  diagnoseDpkgRecovery,
  repairDpkgDatabase,
} from '../../services/dpkgRecoveryManager';

const COLORS = {
  teal: '#116A7B',
  dark: '#0B4C59',
  cream: '#ECE5C7',
  white: '#FFFFFF',
  text: '#243238',
  muted: '#657579',
  red: '#B42318',
  green: '#18794E',
};

export default function DpkgRecoveryPanel() {
  const [loading, setLoading] = useState(false);
  const [diagnosed, setDiagnosed] = useState(false);
  const [repaired, setRepaired] = useState(false);
  const [output, setOutput] = useState(
    'Run diagnosis to check your Debian package database.',
  );
  const [error, setError] = useState('');

  const handleDiagnosis = async () => {
    try {
      setLoading(true);
      setError('');
      setDiagnosed(false);
      setRepaired(false);
      setOutput('Checking status-old safely...');

      const result = await diagnoseDpkgRecovery();

      setOutput(result);

      if (result.includes('UCD_RECOVERY_VALID=YES')) {
        setDiagnosed(true);
      } else {
        setError(
          'The backup did not pass validation. No repair was performed.',
        );
      }
    } catch (e: any) {
      setOutput(e?.message || 'Diagnosis failed.');
      setError('Diagnosis failed. Your active dpkg database was not changed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRepair = () => {
    if (!diagnosed || repaired || loading) {
      return;
    }

    Alert.alert(
      'Repair Debian package database?',
      'This will back up the current dpkg database and replace its status file with the validated status-old backup. Continue only if diagnosis passed.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Repair',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              setError('');
              setOutput('Repairing dpkg database...');

              const result = await repairDpkgDatabase();

              setOutput(result);

              if (result.includes('UCD_RECOVERY_REPAIRED=YES')) {
                setRepaired(true);
              } else {
                setError('Repair could not be confirmed.');
              }
            } catch (e: any) {
              setOutput(e?.message || 'Repair failed.');
              setError(
                'Repair failed. Do not run package installations yet.',
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Debian Database Recovery</Text>

      <Text style={styles.description}>
        Check and repair the Debian dpkg package database without reinstalling
        your Linux environment.
      </Text>

      <TouchableOpacity
        style={[styles.button, loading && styles.disabled]}
        disabled={loading}
        onPress={handleDiagnosis}>
        <Text style={styles.buttonText}>1. Diagnose dpkg</Text>
      </TouchableOpacity>

      {diagnosed && !repaired && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            Backup validation passed. You can now repair the database.
          </Text>
        </View>
      )}

      {diagnosed && !repaired && (
        <TouchableOpacity
          style={[styles.repairButton, loading && styles.disabled]}
          disabled={loading}
          onPress={handleRepair}>
          <Text style={styles.buttonText}>2. Repair dpkg database</Text>
        </TouchableOpacity>
      )}

      {loading && (
        <ActivityIndicator
          size="small"
          color={COLORS.teal}
          style={styles.loader}
        />
      )}

      {repaired && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            Dpkg database repair completed and validated.
          </Text>
        </View>
      )}

      {!!error && (
        <Text style={styles.errorText}>{error}</Text>
      )}

      <Text style={styles.outputTitle}>Recovery log</Text>
      <View style={styles.outputBox}>
        <Text selectable style={styles.outputText}>
          {output}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 16,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#D8E2E3',
  },
  title: {
    color: COLORS.dark,
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 16,
  },
  button: {
    backgroundColor: COLORS.teal,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  repairButton: {
    backgroundColor: COLORS.dark,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
  disabled: {
    opacity: 0.5,
  },
  loader: {
    marginTop: 14,
  },
  successBox: {
    backgroundColor: '#E8F5EE',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
  },
  successText: {
    color: COLORS.green,
    fontSize: 13,
    fontWeight: '600',
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    marginTop: 12,
  },
  outputTitle: {
    color: COLORS.text,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 8,
  },
  outputBox: {
    backgroundColor: '#F2F0EF',
    padding: 12,
    borderRadius: 8,
  },
  outputText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 18,
  },
});
