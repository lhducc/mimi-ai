import pytest
from training.decoder_bias import token_pieces, prefix_paths, names, name_counts


def test_explicit_paths_preserve_spelling_and_only_use_legal_tokens():
    vocabulary = {'\u2581Mi', '\u2581M', '\u2581', 'M', 'i'}
    paths = prefix_paths('MiMi', vocabulary)
    assert len(paths) > 1
    assert len({tuple(path) for path in paths}) == len(paths)
    for path in paths:
        assert ''.join(path) == '\u2581MiMi'
        assert all(piece in vocabulary for piece in path)
    with pytest.raises(ValueError):
        token_pieces('Highlands', vocabulary)


def test_name_scoring_handles_spacing_and_does_not_count_pronouns():
    assert names('Mi Mi ơi, mình muốn Highlands, không phải Jollibee.') == {'MiMi', 'Highlands', 'Jollibee'}
    assert names('Mình ơi, nghe mày nói hai lần rồi.') == set()
    assert name_counts('Mi Mi, MiMi')['MiMi'] == 2
