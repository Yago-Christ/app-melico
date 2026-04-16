import { useState, useEffect } from 'react'
import {
  View, Text, StyleSheet, TouchableOpacity,
  Image, ScrollView, Alert, SafeAreaView, ActivityIndicator
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../src/services/supabase'

export default function ProfileScreen() {
  const router = useRouter()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadProfile() }, [])

  async function loadProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
    setProfile(data)
    setLoading(false)
  }

  async function handleLogout() {
    Alert.alert('Sair', 'Tem certeza que quer sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: async () => { await supabase.auth.signOut() } }
    ])
  }

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} size="large" />
    </SafeAreaView>
  )

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>👤 Perfil</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutBtn}>Sair</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrapper}>
            {profile?.avatar_url
              ? <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
              : <Text style={styles.avatarText}>{(profile?.display_name || '?')[0].toUpperCase()}</Text>
            }
          </View>
          <Text style={styles.name}>{profile?.display_name || 'Sem nome'}</Text>
          {profile?.is_mentor && <Text style={styles.mentorBadge}>⭐ Mentor</Text>}
          {(profile?.location_city || profile?.location_state) && (
            <Text style={styles.location}>📍 {[profile.location_city, profile.location_state].filter(Boolean).join(', ')}</Text>
          )}
        </View>

        {/* Bio */}
        {profile?.bio ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sobre</Text>
            <Text style={styles.cardText}>{profile.bio}</Text>
          </View>
        ) : null}

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.hive_count || 0}</Text>
            <Text style={styles.statLabel}>Colmeias</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.experience_years || 0}</Text>
            <Text style={styles.statLabel}>Anos exp.</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{profile?.experience_level === 'expert' ? '🏆' : profile?.experience_level === 'intermediate' ? '⭐' : '🌱'}</Text>
            <Text style={styles.statLabel}>{profile?.experience_level || 'Iniciante'}</Text>
          </View>
        </View>

        {/* Espécies */}
        {profile?.bee_species?.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Espécies</Text>
            <View style={styles.tags}>
              {profile.bee_species.map((sp, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{sp}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Redes sociais */}
        {(profile?.instagram || profile?.website) && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Contato</Text>
            {profile?.instagram && <Text style={styles.cardText}>📸 {profile.instagram}</Text>}
            {profile?.website && <Text style={styles.cardText}>🌐 {profile.website}</Text>}
          </View>
        )}

        {/* Botão editar */}
        <TouchableOpacity style={styles.editBtn} onPress={() => router.push('/settings')}>
          <Text style={styles.editBtnText}>✏️ Editar Perfil</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#f5f0e8' },
  logoutBtn: { color: '#ef4444', fontSize: 14, fontWeight: '600' },
  content: { padding: 16, gap: 12 },
  avatarSection: { alignItems: 'center', paddingVertical: 20, gap: 8 },
  avatarWrapper: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#132D17', borderWidth: 2, borderColor: '#F59E0B', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: 90, height: 90, borderRadius: 45 },
  avatarText: { fontSize: 36, color: '#F59E0B', fontWeight: 'bold' },
  name: { fontSize: 22, fontWeight: 'bold', color: '#f5f0e8' },
  mentorBadge: { fontSize: 13, color: '#F59E0B', backgroundColor: '#F59E0B15', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  location: { color: '#4a6b50', fontSize: 13 },
  card: { backgroundColor: '#0F2D14', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#1a3d1f', gap: 8 },
  cardTitle: { color: '#8aab90', fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  cardText: { color: '#d4cfc8', fontSize: 14, lineHeight: 20 },
  statsRow: { flexDirection: 'row', backgroundColor: '#0F2D14', borderRadius: 12, borderWidth: 1, borderColor: '#1a3d1f', padding: 16 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#F59E0B' },
  statLabel: { fontSize: 11, color: '#4a6b50', textTransform: 'uppercase' },
  statDivider: { width: 1, backgroundColor: '#1a3d1f' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { backgroundColor: '#132D17', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  tagText: { color: '#8aab90', fontSize: 12 },
  editBtn: { backgroundColor: '#F59E0B', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  editBtnText: { color: '#0A1F0E', fontWeight: 'bold', fontSize: 16 },
})
