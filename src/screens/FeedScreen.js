import { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, TextInput, ActivityIndicator, RefreshControl, Alert
} from 'react-native'
import { supabase } from '../services/supabase'

function Avatar({ profile, size = 40 }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {profile?.avatar_url
        ? <Image source={{ uri: profile.avatar_url }} style={{ width: size, height: size, borderRadius: size / 2 }} />
        : <Text style={styles.avatarText}>{(profile?.display_name || '?')[0].toUpperCase()}</Text>
      }
    </View>
  )
}

export default function FeedScreen() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [likedPosts, setLikedPosts] = useState(new Set())

  useEffect(() => {
    loadUser()
    loadPosts()
  }, [])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
      setProfile(data)
      loadLikes(user.id)
    }
  }

  async function loadLikes(userId) {
    const { data } = await supabase.from('post_likes').select('post_id').eq('user_id', userId)
    if (data) setLikedPosts(new Set(data.map(l => l.post_id)))
  }

  async function loadPosts() {
    const { data: postsData } = await supabase
      .from('posts').select('*').order('created_at', { ascending: false }).limit(50)
    if (!postsData) { setLoading(false); return }

    const userIds = [...new Set(postsData.map(p => p.user_id))]
    const { data: profilesData } = await supabase
      .from('profiles').select('user_id, display_name, avatar_url, location_city').in('user_id', userIds)

    const profileMap = {}
    profilesData?.forEach(p => { profileMap[p.user_id] = p })
    setPosts(postsData.map(p => ({ ...p, profile: profileMap[p.user_id] || null })))
    setLoading(false)
    setRefreshing(false)
  }

  async function createPost() {
    if (!text.trim()) return
    setPosting(true)
    const { error } = await supabase.from('posts').insert({ user_id: user.id, content: text.trim() })
    if (error) Alert.alert('Erro', error.message)
    else { setText(''); loadPosts() }
    setPosting(false)
  }

  async function toggleLike(postId) {
    const liked = likedPosts.has(postId)
    const post = posts.find(p => p.id === postId)
    if (!post) return
    if (liked) {
      await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id)
      setLikedPosts(s => { const n = new Set(s); n.delete(postId); return n })
      setPosts(ps => ps.map(p => p.id === postId ? { ...p, likes_count: Math.max(0, p.likes_count - 1) } : p))
    } else {
      await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id })
      setLikedPosts(s => new Set([...s, postId]))
      setPosts(ps => ps.map(p => p.id === postId ? { ...p, likes_count: p.likes_count + 1 } : p))
    }
  }

  function timeAgo(date) {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000)
    if (diff < 60) return 'agora'
    if (diff < 3600) return `${Math.floor(diff / 60)}min`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h`
    return `${Math.floor(diff / 86400)}d`
  }

  function renderPost({ item }) {
    const liked = likedPosts.has(item.id)
    return (
      <View style={styles.post}>
        <View style={styles.postHeader}>
          <Avatar profile={item.profile} />
          <View style={styles.postInfo}>
            <Text style={styles.postName}>{item.profile?.display_name || 'Usuário'}</Text>
            <Text style={styles.postMeta}>{item.profile?.location_city} · {timeAgo(item.created_at)}</Text>
          </View>
        </View>
        {item.content ? <Text style={styles.postContent}>{item.content}</Text> : null}
        {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.postImage} /> : null}
        <View style={styles.postActions}>
          <TouchableOpacity style={styles.likeBtn} onPress={() => toggleLike(item.id)}>
            <Text style={[styles.likeIcon, liked && styles.liked]}>{liked ? '❤️' : '🤍'}</Text>
            <Text style={[styles.likeCount, liked && styles.liked]}>{item.likes_count > 0 ? item.likes_count : ''} Curtir</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🐝 Feed</Text>
      </View>

      {/* Criar post */}
      <View style={styles.createPost}>
        <Avatar profile={profile} size={36} />
        <TextInput
          style={styles.postInput}
          placeholder="Compartilhe algo..."
          placeholderTextColor="#4a6b50"
          value={text}
          onChangeText={setText}
          multiline
        />
        <TouchableOpacity style={styles.sendBtn} onPress={createPost} disabled={posting || !text.trim()}>
          {posting ? <ActivityIndicator color="#0A1F0E" size="small" /> : <Text style={styles.sendBtnText}>✈️</Text>}
        </TouchableOpacity>
      </View>

      {/* Lista de posts */}
      {loading ? (
        <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={item => item.id}
          renderItem={renderPost}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPosts() }} tintColor="#F59E0B" />}
          ListEmptyComponent={<Text style={styles.empty}>Nenhum post ainda. Seja o primeiro! 🍯</Text>}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  header: { paddingTop: 54, paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#f5f0e8' },
  createPost: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  postInput: { flex: 1, backgroundColor: '#132D17', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, color: '#f5f0e8', fontSize: 14, maxHeight: 80 },
  sendBtn: { backgroundColor: '#F59E0B', borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  sendBtnText: { fontSize: 16 },
  avatar: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#F59E0B', fontWeight: 'bold', fontSize: 14 },
  post: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  postInfo: { flex: 1 },
  postName: { color: '#f5f0e8', fontWeight: '600', fontSize: 14 },
  postMeta: { color: '#4a6b50', fontSize: 12, marginTop: 2 },
  postContent: { color: '#d4cfc8', fontSize: 14, lineHeight: 20, marginBottom: 10 },
  postImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 10 },
  postActions: { flexDirection: 'row', gap: 16, paddingTop: 8 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeIcon: { fontSize: 16 },
  likeCount: { color: '#4a6b50', fontSize: 13 },
  liked: { color: '#ef4444' },
  empty: { textAlign: 'center', color: '#4a6b50', marginTop: 60, fontSize: 15 },
})
