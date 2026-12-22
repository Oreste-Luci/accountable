import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api, saveErrorMessage } from '@/shared/api';
import { showProblem } from '@/shared/ui/Toaster';
import type { Deal } from '../deals/api';
import { applyMove, cardAbove, withSavedDeal, type Board, type Move } from './board';

const BOARD = ['pipeline'];
const MOVES = ['pipeline', 'move'];

/** The board as last saved, with the moves still being saved already made on it. */
export function usePipeline() {
  const saved = useQuery({ queryKey: BOARD, queryFn: () => api.get<Board>('/pipeline') });
  const waiting = useMutationState({
    filters: { mutationKey: MOVES, status: 'pending' },
    select: (mutation) => mutation.state.variables as Move,
  });
  const board = useMemo(
    () => saved.data && waiting.reduce((board, move) => applyMove(board, move), saved.data),
    [saved.data, waiting],
  );
  return { board, isError: saved.isError };
}

/**
 * Saves a card's new place. Moves are saved one at a time, in order.
 *
 * A move shows on the board for as long as it's being saved. If it fails it's simply no longer
 * there, and the moves made after it stay.
 */
export function useMoveDeal() {
  const queryClient = useQueryClient();
  // A board read before a move was saved would undo it on screen, so it's dropped.
  const stopReading = () => queryClient.cancelQueries({ queryKey: BOARD });

  return useMutation({
    mutationKey: MOVES,
    scope: { id: 'pipeline-moves' },
    meta: { refreshesItself: true },
    mutationFn: (move: Move) => {
      const board = queryClient.getQueryData<Board>(BOARD);
      const after = board ? cardAbove(board, move) : (move.above[0] ?? null);
      return api.post<Deal>(`/deals/${move.id}/move`, { stage: move.stage, after_id: after });
    },
    onMutate: stopReading,
    onSuccess: async (deal, move) => {
      await stopReading();
      queryClient.setQueryData<Board>(
        BOARD,
        (board) => board && withSavedDeal(applyMove(board, move), deal),
      );
    },
    onError: (error) => showProblem(saveErrorMessage(error)),
    onSettled: () => {
      const isLast = queryClient.isMutating({ mutationKey: MOVES }) === 1;
      if (isLast) void queryClient.invalidateQueries();
    },
  });
}
