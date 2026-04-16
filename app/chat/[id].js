import { useState, useEffect, useRef } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, TextInput, ActivityIndicator, SafeAreaView,
  KeyboardAvoidingView, Platform
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { supabase } from '../../src/services/supabase'

function Avatar({ profile, size = 36 }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {profile?.avatar_url
        ? <Image source={{ uri: profile.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <Text style={styles.avatarText}>{(profile?.display_name || '?')[0].toUpperCase()}</Text>
      }
    </View>
  )
}

function formatTime(date) {
  return new Date(date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export default function ChatScreen() {
  const { id: peerId } = useLocalSearchParams()
  const router = useRouter()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [user, setUser] = useState(null)
  const [peerProfile, setPeerProfile] = useState(null)
  const flatListRef = useRef(null)
  const channelRef = useRef(null)

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (!user) return

      // Carregar perfil do peer
      const { data: prof } = await supabase.from('profiles').select('*').eq('user_id', peerId).single()
      setPeerProfile(prof)

      // Carregar mensagens
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true })
      setMessages(data || [])
      setLoading(false)

      // Marcar como lidas
      await supabase.from('messages').update({ read: true })
        .eq('sender_id', peerId).eq('receiver_id', user.id).eq('read', false)

      // Realtime
      if (channelRef.current) supabase.removeChannel(channelRef.current)
      const channel = supabase
        .channel(`chat-${user.id}-${peerId}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`
        }, payload => {
          if (payload.new.sender_id === peerId) {
            setMessages(m => [...m, payload.new])
          }
        })
        .subscribe()
      channelRef.current = channel
    }

    init()

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current)
    }
  }, [peerId])

  async function sendMessage() {
    if (!text.trim() || !user || sending) return
    setSending(true)
    const msg = { sender_id: user.id, receiver_id: peerId, content: text.trim(), read: false }
    const { data } = await supabase.from('messages').insert(msg).select().single()
    if (data) setMessages(m => [...m, data])
    setText('')
    setSending(false)
  }

  function renderMessage({ item }) {
    const isMe = item.sender_id === user?.id
    return (
      <View style={[styles.msgRow, isMe && styles.msgRowMe]}>
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
          <Text style={[styles.bubbleText, isMe && styles.bubbleTextMe]}>{item.content}</Text>
          <Text style={[styles.bubbleTime, isMe && styles.bubbleTimeMe]}>
            {formatTime(item.created_at)}{isMe && item.read ? ' ✓✓' : ''}
          </Text>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Avatar profile={peerProfile} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{peerProfile?.display_name || 'Usuário'}</Text>
          {peerProfile?.location_city && <Text style={styles.headerSub}>{peerProfile.location_city}</Text>}
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {loading ? (
          <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            renderItem={renderMessage}
            contentContainerStyle={{ padding: 12, gap: 4 }}
            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', marginTop: 60 }}>
                <Text style={{ fontSize: 40 }}>💬</Text>
                <Text style={{ color: '#4a6b50', marginTop: 12 }}>Inicie a conversa!</Text>
              </View>
            }
          />
        )}

        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            placeholder="Digite uma mensagem..."
            placeholderTextColor="#4a6b50"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]}
            onPress={sendMessage}
            disabled={!text.trim() || sending}>
            {sending
              ? <ActivityIndicator color="#0A1F0E" size="small" />
              : <Text style={styles.sendBtnText}>➤</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  backBtn: { padding: 4 },
  backText: { color: '#F59E0B', fontSize: 22 },
  headerInfo: { flex: 1 },
  headerName: { color: '#f5f0e8', fontWeight: '600', fontSize: 15 },
  headerSub: { color: '#4a6b50', fontSize: 12 },
  avatar: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: '#F59E0B', fontWeight: 'bold', fontSize: 14 },
  msgRow: { flexDirection: 'row', justifyContent: 'flex-start', marginVertical: 2 },
  msgRowMe: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '75%', padding: 10, borderRadius: 16 },
  bubbleMe: { backgroundColor: '#F59E0B', borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', borderBottomLeftRadius: 4 },
  bubbleText: { color: '#f5f0e8', fontSize: 14, lineHeight: 20 },
  bubbleTextMe: { color: '#0A1F0E' },
  bubbleTime: { color: '#8aab90', fontSize: 10, marginTop: 4, textAlign: 'right' },
  bubbleTimeMe: { color: '#78350f' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: '#1a3d1f' },
  input: { flex: 1, backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, color: '#f5f0e8', fontSize: 14, maxHeight: 80 },
  sendBtn: { backgroundColor: '#F59E0B', borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { color: '#0A1F0E', fontSize: 16, fontWeight: 'bold' },
})
