import type { GameQueryMap } from '@/types/GameEvents';

type QueryMap<Q> = { [K in keyof Q]: { result: unknown } };

type GameQueryHandler<
  Q extends QueryMap<Q>,
  K extends keyof Q,
> = () => Q[K]['result'];

/**
 * Module for UI to query game state and register handlers for game-side queries.
 * NOTE: Most likely you can use `gameEventBus` for most game-related events instead of directly querying the game state.
 */
class GameQuery<Q extends QueryMap<Q>> {
  private providers: { [K in keyof Q]?: GameQueryHandler<Q, K> } = {};

  /**
   * Register the game-side handler for a query. Returns an unregister function.
   *
   * @throws Error if a provider is already registered for the query
   */
  provide<K extends keyof Q>(
    name: K,
    handler: GameQueryHandler<Q, K>,
  ): () => void {
    if (this.providers[name] !== undefined) {
      throw new Error(`Query provider already registered: ${String(name)}`);
    }
    this.providers[name] = handler;

    return () => {
      if (this.providers[name] === handler) {
        this.providers[name] = undefined;
      }
    };
  }

  /**
   * Throws if no provider is registered for the query.
   */
  query<K extends keyof Q>(name: K): Q[K]['result'] {
    const handler = this.providers[name];
    if (handler === undefined) {
      throw new Error(`No provider registered for query: ${String(name)}`);
    }
    return handler();
  }
}

export const gameQuery = new GameQuery<GameQueryMap>();
