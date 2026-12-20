import { COR } from '../tema/cores';
import * as WebBrowser from 'expo-web-browser';
import { Check, ExternalLink } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import type { Curso } from '../dados/exemplos';
import { useProgresso } from '../dados/progresso';

export function CursoLinha({ curso }: { curso: Curso }) {
  const { cursosVistos, marcarCurso } = useProgresso();
  const visto = cursosVistos.includes(curso.id);
  return (
    <Pressable
      className="min-h-toque flex-row items-center gap-3 border-t border-borda py-3 active:opacity-70"
      onPress={() => {
        marcarCurso(curso.id);
        WebBrowser.openBrowserAsync(curso.url);
      }}
      accessibilityRole="link"
    >
      <View className="flex-1">
        <Text className="text-base text-texto">{curso.titulo}</Text>
        <Text className="text-sm text-apagado">
          {curso.fonte} · grátis{curso.horas ? ` · ${curso.horas} h` : ''}
        </Text>
      </View>
      {visto ? <Check size={18} color={COR['nivel-forte']} /> : <ExternalLink size={18} color={COR.apagado} />}
    </Pressable>
  );
}
