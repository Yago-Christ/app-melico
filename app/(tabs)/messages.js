import { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, ActivityIndicator, SafeAreaView
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '../../src/services/supabase'

function Avatar({ profile, size = 44 }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {profile?.avatar_url
        ? <Image source={{ uri: profile.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <Text style={styles.avatarText}>{(profile?.display_name || '?')[0].toUpperCase()}</Text>
      }
    </View>
  )
}

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 60) return 'agora'
  if (diff < 3600) return `${Math.floor(diff / 60)}min`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
}

export default function MessagesScreen() {
  const router = useRouter()
  const [conversations, setConversations] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)

  useEffect(() => {
    loadUser()
  }, [])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    if (user) loadConversations(user.id)
  }

  async function loadConversations(userId) {
    const { data } = await supabase
      .from('messages')
      .select('sender_id, receiver_id, content, created_at, read')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false })

    if (!data) { setLoading(false); return }

    const peerIds = [...new Set(data.map(m => m.sender_id === userId ? m.receiver_id : m.sender_id))]
    if (peerIds.length === 0) { setConversations([]); setLoading(false); return }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url, location_city')
      .in('user_id', peerIds)

    const convs = peerIds.map(peerId => {
      const msgs = data.filter(m =>
        (m.sender_id === userId && m.receiver_id === peerId) ||
        (m.sender_id === peerId && m.receiver_id === userId)
      )
      const lastMsg = msgs[0]
      const unread = msgs.filter(m => m.sender_id === peerId && !m.read).length
      const profile = profiles?.find(p => p.user_id === peerId)
      return { peerId, profile, lastMsg, unread }
    })

    setConversations(convs)
    setLoading(false)
  }

  function renderConversation({ item }) {
    return (
      <TouchableOpacity style={styles.conv} onPress={() => router.push(`/chat/${item.peerId}`)}>
        <Avatar profile={item.profile} />
        <View style={styles.convInfo}>
          <View style={styles.convRow}>
            <Text style={styles.convName}>{item.profile?.display_name || 'Usuário'}</Text>
            {item.lastMsg && <Text style={styles.convTime}>{timeAgo(item.lastMsg.created_at)}</Text>}
          </View>
          <View style={styles.convRow}>
            <Text style={styles.convLast} numberOfLines={1}>
              {item.lastMsg?.content || 'Iniciar conversa'}
            </Text>
            {item.unread > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.unread}</Text>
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
        <Text style={styles.headerTitle}>💬 Mensagens</Text>
      </View>

      {loading ? (
        <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.peerId}
          renderItem={renderConversation}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Text style={{ fontSize: 40 }}>💬</Text>
              <Text style={{ color: '#4a6b50', marginTop: 12 }}>Nenhuma conversa ainda</Text>
              <TouchableOpacity style={styles.exploreBtn} onPress={() => router.push('/(tabs)/explore')}>
                <Text style={styles.exploreBtnText}>Encontrar apicultores</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  header: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#f5f0e8' },
  avatar: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: '#F59E0B', fontWeight: 'bold', fontSize: 16 },
  conv: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  convInfo: { flex: 1, gap: 4 },
  convRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  convName: { color: '#f5f0e8', fontWeight: '600', fontSize: 15 },
  convTime: { color: '#4a6b50', fontSize: 11 },
  convLast: { color: '#4a6b50', fontSize: 13, flex: 1 },
  badge: { backgroundColor: '#F59E0B', borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#0A1F0E', fontSize: 11, fontWeight: 'bold' },
  exploreBtn: { marginTop: 16, backgroundColor: '#F59E0B20', borderWidth: 1, borderColor: '#F59E0B', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  exploreBtnText: { color: '#F59E0B', fontWeight: '600' },
})
