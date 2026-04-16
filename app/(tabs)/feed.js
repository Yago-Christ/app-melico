import { useState, useEffect } from 'react'
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  Image, TextInput, ActivityIndicator, RefreshControl, Alert, SafeAreaView
} from 'react-native'
import { supabase } from '../../src/services/supabase'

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

function timeAgo(date) {
  const diff = Math.floor((Date.now() - new Date(date)) / 1000)
  if (diff < 60) return 'agora'
  if (diff < 3600) return `${Math.floor(diff / 60)}min`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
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

  useEffect(() => { loadUser(); loadPosts() }, [])

  async function loadUser() {
    const { data: { user } } = await supabase.auth.getUser()
    setUser(user)
    if (user) {
      const { data } = await supabase.from('profiles').select('*').eq('user_id', user.id).single()
      setProfile(data)
      const { data: likes } = await supabase.from('post_likes').select('post_id').eq('user_id', user.id)
      if (likes) setLikedPosts(new Set(likes.map(l => l.post_id)))
    }
  }

  async function loadPosts() {
    const { data: postsData } = await supabase
      .from('posts').select('*').order('created_at', { ascending: false }).limit(50)
    if (!postsData) { setLoading(false); setRefreshing(false); return }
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
    if (!text.trim() || !user) return
    setPosting(true)
    const { error } = await supabase.from('posts').insert({ user_id: user.id, content: text.trim() })
    if (error) Alert.alert('Erro', error.message)
    else { setText(''); loadPosts() }
    setPosting(false)
  }

  async function toggleLike(postId) {
    if (!user) return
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

  function renderPost({ item }) {
    const liked = likedPosts.has(item.id)
    return (
      <View style={styles.post}>
        <View style={styles.postHeader}>
          <Avatar profile={item.profile} />
          <View style={styles.postInfo}>
            <Text style={styles.postName}>{item.profile?.display_name || 'Usuário'}</Text>
            <Text style={styles.postMeta}>{[item.profile?.location_city, timeAgo(item.created_at)].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
        {item.content ? <Text style={styles.postContent}>{item.content}</Text> : null}
        {item.image_url ? <Image source={{ uri: item.image_url }} style={styles.postImage} resizeMode="cover" /> : null}
        <View style={styles.postActions}>
          <TouchableOpacity style={styles.likeBtn} onPress={() => toggleLike(item.id)}>
            <Text style={styles.likeIcon}>{liked ? '❤️' : '🤍'}</Text>
            <Text style={[styles.likeText, liked && { color: '#ef4444' }]}>
              {item.likes_count > 0 ? item.likes_count : ''} Curtir
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🐝 Feed</Text>
      </View>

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
        <TouchableOpacity style={[styles.sendBtn, (!text.trim() || posting) && { opacity: 0.5 }]}
          onPress={createPost} disabled={posting || !text.trim()}>
          {posting
            ? <ActivityIndicator color="#0A1F0E" size="small" />
            : <Text style={{ fontSize: 16 }}>➤</Text>
          }
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color="#F59E0B" style={{ marginTop: 40 }} size="large" />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={item => item.id}
          renderItem={renderPost}
          refreshControl={
            <RefreshControl refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); loadPosts() }}
              tintColor="#F59E0B" />
          }
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 60 }}>
              <Text style={{ fontSize: 40 }}>🍯</Text>
              <Text style={{ color: '#4a6b50', marginTop: 12, fontSize: 15 }}>Nenhum post ainda. Seja o primeiro!</Text>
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
  createPost: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  postInput: { flex: 1, backgroundColor: '#132D17', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, color: '#f5f0e8', fontSize: 14, maxHeight: 80 },
  sendBtn: { backgroundColor: '#F59E0B', borderRadius: 20, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: '#F59E0B', fontWeight: 'bold', fontSize: 14 },
  post: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#1a3d1f' },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  postInfo: { flex: 1 },
  postName: { color: '#f5f0e8', fontWeight: '600', fontSize: 14 },
  postMeta: { color: '#4a6b50', fontSize: 12, marginTop: 2 },
  postContent: { color: '#d4cfc8', fontSize: 14, lineHeight: 20, marginBottom: 10 },
  postImage: { width: '100%', height: 200, borderRadius: 12, marginBottom: 10 },
  postActions: { flexDirection: 'row', gap: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#1a3d1f' },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 8 },
  likeIcon: { fontSize: 16 },
  likeText: { color: '#4a6b50', fontSize: 13 },
})
