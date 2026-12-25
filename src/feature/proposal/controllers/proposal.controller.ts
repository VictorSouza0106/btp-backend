import type { FastifyBaseLogger, FastifyReply, FastifyRequest } from 'fastify';
import { ProposalModel, SupabaseUnavailableError } from '../models/proposal.model.ts';
import type { ProposalCreateInput, ProposalUpdateInput } from '../types/proposal.types.ts';

interface IdParams {
  id: string;
}

export class ProposalController {
  private readonly proposalModel: ProposalModel;

  constructor(proposalModel: ProposalModel) {
    this.proposalModel = proposalModel;
  }

  list = async (_request: FastifyRequest, reply: FastifyReply) => {
    try {
      return reply.send(await this.proposalModel.findAll());
    } catch (error) {
      return this.handleError(reply, _request.log, error);
    }
  };

  getById = async (request: FastifyRequest<{ Params: IdParams }>, reply: FastifyReply) => {
    try {
      const proposal = await this.proposalModel.findById(request.params.id);

      if (!proposal) {
        return reply.code(404).send({ error: 'Proposal não encontrada.' })
      }

      return reply.send(proposal);
    } catch (error) {
      return this.handleError(reply, request.log, error);
    }
  };

  create = async (
    request: FastifyRequest<{ Body: ProposalCreateInput }>,
    reply: FastifyReply,
  ) => {
    try {
      const proposal = await this.proposalModel.create(request.body);
      return reply.code(201).send(proposal);
    } catch (error) {
      return this.handleError(reply, request.log, error);
    }
  };

  update = async (
    request: FastifyRequest<{ Params: IdParams; Body: ProposalUpdateInput }>,
    reply: FastifyReply,
  ) => {
    try {
      const proposal = await this.proposalModel.update(request.params.id, request.body);

      if (!proposal) {
        return reply.code(404).send({ error: 'Proposal não encontrada.' });
      }

      return reply.send(proposal);
    } catch (error) {
      return this.handleError(reply, request.log, error);
    }
  };

  delete = async (request: FastifyRequest<{ Params: IdParams }>, reply: FastifyReply) => {
    try {
      const deleted = await this.proposalModel.delete(request.params.id);

      if (!deleted) {
        return reply.code(404).send({ error: 'Proposal não encontrada.' });
      }

      return reply.code(204).send();
    } catch (error) {
      return this.handleError(reply, request.log, error);
    }
  };

  private handleError(reply: FastifyReply, log: FastifyBaseLogger, error: unknown) {
    if (error instanceof SupabaseUnavailableError) {
      return reply.code(503).send({ error: error.message });
    }

    log.error({ err: error }, 'Falha ao acessar proposals no Supabase.');
    return reply.code(500).send({ error: 'Erro ao acessar proposals.' });
  }
}
