// Para rodar as regras em TypeScript direto no Node (22.18 ou mais novo, que tira os tipos sozinho):
// os imports do app não têm a extensão ".ts", então este gancho tenta com ela.
import { registerHooks } from 'node:module';
registerHooks({
  resolve(spec, ctx, next) {
    try { return next(spec, ctx); } catch (e) {
      if (spec.startsWith('.') && !/\.\w+$/.test(spec)) return next(spec + '.ts', ctx);
      throw e;
    }
  },
});
