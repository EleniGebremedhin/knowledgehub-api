const voteService = require("../services/vote.service");

function castFor(targetType) {
  return async (req, res) => {
    const result = await voteService.setVote(
      targetType,
      req.validated.params.id,
      req.user.id,
      req.validated.body.voteType
    );
    res.json({ data: result });
  };
}

module.exports = { castFor };
