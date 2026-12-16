import React from 'react';
import {FlatList, Pressable, RefreshControl, Text, View} from 'react-native';
import {COLORS} from '../../theme';
import {useLoader} from '../../hooks/useLoader';
import {DashboardSummary, getDashboardSummary} from '../../services/hosting.api';
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Loading,
  Pill,
  ScreenHeader,
  styles,
} from './ui';

/* ============================================================
   ServersScreen: every server the account owns, with live status.
   ============================================================ */

type Props = {
  onBack: () => void;
  onOpenServer: (serverId: string) => void;
  onCreateServer: () => void;
};

type Item = DashboardSummary['servers']['items'][number];

const ServersScreen = ({onBack, onOpenServer, onCreateServer}: Props) => {
  const {data, error, loading, refreshing, reload} = useLoader(
    getDashboardSummary,
    [],
    8000,
  );

  const servers = data?.servers.items ?? [];

  const renderItem = ({item}: {item: Item}) => (
    <Pressable
      onPress={() => onOpenServer(item.id)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${item.name}`}
      style={({pressed}) => pressed && styles.pressed}>
      <Card>
        <View style={styles.between}>
          <View style={styles.flex}>
            <Text style={styles.title} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.caption} numberOfLines={1}>
              {item.runtime ?? 'Not deployed yet'}
              {item.port ? `  ·  port ${item.port}` : ''}
              {item.totalRequests > 0 ? `  ·  ${item.totalRequests} requests` : ''}
            </Text>
          </View>
          <Pill status={item.status} />
        </View>
      </Card>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title="Servers"
        subtitle={
          data
            ? `${data.servers.running} running of ${data.servers.total}`
            : undefined
        }
        onBack={onBack}
        right={<Button title="New" compact onPress={onCreateServer} />}
      />

      {loading && !data ? (
        <Loading text="Loading servers" />
      ) : (
        <FlatList
          data={servers}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={reload}
              tintColor={COLORS.teal}
            />
          }
          ListHeaderComponent={
            error ? <ErrorBanner message={error} onRetry={reload} /> : null
          }
          ListEmptyComponent={
            error ? null : (
              <EmptyState
                title="No servers yet"
                message="Create a server from a Git repository and SpareShare will run it on your device."
                action={<Button title="Create a server" onPress={onCreateServer} />}
              />
            )
          }
        />
      )}
    </View>
  );
};

export default ServersScreen;
