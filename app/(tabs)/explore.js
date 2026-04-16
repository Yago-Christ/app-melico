import { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, TextInput, ActivityIndicator, SafeAreaView
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../src/services/supabase'

function Avatar({ profile, size = 48 }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {profile?.avatar_url
        ? <Image source={{ uri: profile.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <Text style={[styles.avatarText, { fontSize: size * 0.35 }]}>{(profile?.display_name || '?')[0].toUpperCase()}</Text>
      }
    </View>
  )
}

export default function ExploreScreen() {
  const router = useRouter()
  const [profiles, setProfiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')

  useEffect(() => {
    const timeout = setTimeout(() => loadProfiles(), 300)
    return () => clearTimeout(timeout)
  }, [search, filter])

  async function loadProfiles() {
    setLoading(true)
    let query = supabase.from('profiles')
      .select('user_id, display_name, avatar_url, location_city, location_state, experience_level, is_mentor, hive_count, bee_species')
      .eq('approved', true)
      .order('created_at', { ascending: false })

    if (search) query = query.or(`display_name.ilike.%${search}%,location_city.ilike.%${search}%`)
    if (filter === 'mentor') query = query.eq('is_mentor', true)
    if (filter === 'beginner') query = query.eq('experience_level', 'beginner')
    if (filter === 'intermediate') query = query.eq('experience_level', 'intermediate')
    if (filter === 'expert') query = query.eq('experience_level', 'expert')

    const { data } = await query.limit(50)
    setProfiles(data || [])
    setLoading(false)
  }

  const filters = [
    { key: '', label: 'Todos' },
    { key: 'mentor', label: '⭐ Mentores' },
    { key: 'beginner', label: 'Iniciante' },
    { key: 'intermediate', label: 'Intermediário' },
    { key: 'expert', label: 'Especialista' },
  ]

  function renderProfile({ item }) {
    return (
      <TouchableOpacity style={styles.card} onPress={() => router.push(`/profile/${item.user_id}`)}>
        <Avatar profile={item} size={52} />
        <View style={styles.cardInfo}>
          <View style={styles.cardRow}>
            <Text style={styles.cardName}>{item.display_name}</Text>
            {item.is_mentor && <Text style={styles.mentorBadge}>⭐ Mentor</Text>}
          </View>
          {(item.location_city || item.location_state) && (
            <Text style={styles.cardLocation}>📍 {[item.location_city, item.location_state].filter(Boolean).join(', ')}</Text>
          )}
          <View style={styles.cardTags}>
            {item.experience_level && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>{item.experience_level}</Text>
              </View>
            )}
            {item.hive_count > 0 && (
              <View style={styles.tag}>
                <Text style={styles.tagText}>🍯 {item.hive_count} colmeias</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🔍 Explorar</Text>
        <TextInput
          style={styles.search}
          placeholder="Buscar por nome ou cidade..."
          placeholderTextColor="#4a6b50"
          value={search}
          onChangeText={setSearch}
        />
        <FlatList
          horizontal
          data={filters}
          keyExtractor={item => item.key}
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterBtn, filter === item.key && styles.filterBtnActive]}
              onPress={() => setFilter(item.key)}>
              <Text style={[styles.filterText, filter === item.key && styles.filterTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={profiles}
          keyExtractor={item => item.user_id}
          renderItem={renderProfile}
          contentContainerStyle={{ padding: 12, gap: 10 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Text style={{ fontSize: 40 }}>🍯</Text>
              <Text style={{ color: '#4a6b50', marginTop: 12 }}>Nenhum apicultor encontrado</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#f5f0e8', marginBottom: 10 },
  search: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', borderRadius: 10, padding: 10, color: '#f5f0e8', fontSize: 14 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#1a3d1f', marginRight: 8 },
  filterBtnActive: { backgroundColor: '#F59E0B20', borderColor: '#F59E0B' },
  filterText: { color: '#4a6b50', fontSize: 13 },
  filterTextActive: { color: '#F59E0B' },
  card: { flexDirection: 'row', gap: 12, backgroundColor: '#0F2D14', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#1a3d1f' },
  avatar: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: '#F59E0B', fontWeight: 'bold' },
  cardInfo: { flex: 1, gap: 4 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { color: '#f5f0e8', fontWeight: '600', fontSize: 15 },
  mentorBadge: { fontSize: 11, color: '#F59E0B', backgroundColor: '#F59E0B15', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  cardLocation: { color: '#4a6b50', fontSize: 12 },
  cardTags: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 },
  tag: { backgroundColor: '#132D17', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  tagText: { color: '#8aab90', fontSize: 11 },
})
