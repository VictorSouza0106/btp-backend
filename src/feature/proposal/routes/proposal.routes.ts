import type { FastifyPluginAsync } from 'fastify';
import { ProposalController } from '../controllers/proposal.controller.ts';
import { ProposalModel } from '../models/proposal.model.ts';
import type { ProposalCreateInput, ProposalUpdateInput } from '../types/proposal.types.ts';

const idParamsSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
  },
  required: ['id'],
  additionalProperties: false,
};

const proposalBodySchema = {
  type: 'object',
  properties: {
    customer: { type: 'string' },
    plans: {},
    url: { type: ['string', 'null'] },
    task: { type: ['integer', 'null'] },
    event_type: { type: ['string', 'null'] },
  },
  additionalProperties: false,
};

const proposalUpdateBodySchema = {
  ...proposalBodySchema,
  minProperties: 1,
};

export const proposalRoutes: FastifyPluginAsync = async (app) => {
  const controller = new ProposalController(new ProposalModel(app.supabase));

  app.get('/', controller.list);
  app.get<{ Params: { id: string } }>('/:id', { schema: { params: idParamsSchema } }, controller.getById);
  app.post<{ Body: ProposalCreateInput }>('/', { schema: { body: proposalBodySchema } }, controller.create);
  app.patch<{ Params: { id: string }; Body: ProposalUpdateInput }>(
    '/:id',
    { schema: { params: idParamsSchema, body: proposalUpdateBodySchema } },
    controller.update,
  );
  app.delete<{ Params: { id: string } }>('/:id', { schema: { params: idParamsSchema } }, controller.delete);
};
