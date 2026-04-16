import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform
} from 'react-native'
import { supabase } from '../services/supabase'

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    if (!email || !password) { Alert.alert('Preencha todos os campos'); return }
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) Alert.alert('Erro', error.message)
    // Não precisa navegar — o App.js detecta a sessão automaticamente
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.inner}>
        <Text style={styles.logo}>🐝</Text>
        <Text style={styles.title}>Melico</Text>
        <Text style={styles.subtitle}>Comunidade Apícola Digital</Text>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="E-mail"
            placeholderTextColor="#4a6b50"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextInput
            style={styles.input}
            placeholder="Senha"
            placeholderTextColor="#4a6b50"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#0A1F0E" /> : <Text style={styles.btnText}>Entrar</Text>}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0A1F0E' },
  inner: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  logo: { fontSize: 60, marginBottom: 8 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#f5f0e8', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#4a6b50', marginBottom: 40 },
  form: { width: '100%', gap: 12 },
  input: {
    backgroundColor: '#132D17', borderWidth: 1, borderColor: '#1a3d1f',
    borderRadius: 10, padding: 14, color: '#f5f0e8', fontSize: 15
  },
  btn: {
    backgroundColor: '#F59E0B', borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 8
  },
  btnText: { color: '#0A1F0E', fontWeight: 'bold', fontSize: 16 },
})
