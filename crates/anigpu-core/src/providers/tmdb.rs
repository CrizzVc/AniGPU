use serde::Deserialize;

use crate::{Error, Result};

const ANIMATION_GENRE_ID: u32 = 16;

#[derive(Deserialize)]
struct TmdbSearchResponse {
    results: Vec<TmdbSeries>,
}

#[derive(Deserialize)]
struct TmdbSeries {
    poster_path: Option<String>,
    backdrop_path: Option<String>,
    #[serde(default)]
    genre_ids: Vec<u32>,
}

pub struct Tmdb;

impl Tmdb {
    const BASE_URL: &'static str = "https://api.themoviedb.org/3";
    const IMAGE_BASE: &'static str = "https://image.tmdb.org/t/p/original";

    pub async fn find_anime_images(title: &str) -> Result<(Option<String>, Option<String>)> {
        let api_key = std::env::var("TMDB_API_KEY")
            .ok()
            .filter(|key| !key.trim().is_empty())
            .ok_or_else(|| Error::Configuration("TMDB_API_KEY no está configurada".to_string()))?;

        let title = title.trim();
        if title.is_empty() {
            return Ok((None, None));
        }

        let primary_language = if contains_japanese(title) {
            "ja-JP"
        } else {
            "es-ES"
        };
        if let Some(series) = Self::search_anime(title, primary_language, &api_key).await? {
            return Ok(Self::image_urls(series));
        }

        if contains_japanese(title) {
            if let Some(english_title) = Self::find_english_title(title).await {
                if !english_title.eq_ignore_ascii_case(title) {
                    if let Some(series) =
                        Self::search_anime(&english_title, "en-US", &api_key).await?
                    {
                        return Ok(Self::image_urls(series));
                    }
                }
            }
        }

        Ok((None, None))
    }

    async fn search_anime(
        title: &str,
        language: &str,
        api_key: &str,
    ) -> Result<Option<TmdbSeries>> {
        let url = format!(
            "{}/search/tv?api_key={}&query={}&language={}",
            Self::BASE_URL,
            urlencoding::encode(api_key),
            urlencoding::encode(title),
            urlencoding::encode(language)
        );
        let response = crate::http::client()
            .get(url)
            .send()
            .await
            .map_err(|_| Error::Tmdb("No se pudo conectar con TMDB".to_string()))?;

        let status = response.status();
        if !status.is_success() {
            return Err(Error::Tmdb(format!(
                "TMDB respondió con el estado HTTP {status}"
            )));
        }

        let body = response
            .text()
            .await
            .map_err(|_| Error::Tmdb("No se pudo leer la respuesta de TMDB".to_string()))?;
        let response: TmdbSearchResponse = serde_json::from_str(&body)?;

        Ok(select_anime(response.results))
    }

    async fn find_english_title(title: &str) -> Option<String> {
        let url = format!(
            "https://kitsu.io/api/edge/anime?filter[text]={}&page[limit]=1",
            urlencoding::encode(title)
        );
        let response = match crate::http::client().get(url).send().await {
            Ok(response) if response.status().is_success() => response,
            Ok(response) => {
                tracing::warn!("Kitsu title lookup returned HTTP {}", response.status());
                return None;
            }
            Err(_) => {
                tracing::warn!("Kitsu title lookup request failed");
                return None;
            }
        };

        let body = match response.json::<serde_json::Value>().await {
            Ok(body) => body,
            Err(_) => {
                tracing::warn!("Kitsu title lookup returned invalid JSON");
                return None;
            }
        };

        let attributes = body["data"].as_array()?.first()?.get("attributes")?;
        let english_title = [
            attributes["titles"]["en"].as_str(),
            attributes["titles"]["en_us"].as_str(),
            attributes["canonicalTitle"].as_str(),
        ]
        .into_iter()
        .flatten()
        .map(str::trim)
        .find(|candidate| !candidate.is_empty())
        .map(str::to_string);
        english_title
    }

    fn image_urls(series: TmdbSeries) -> (Option<String>, Option<String>) {
        let poster = series
            .poster_path
            .map(|path| format!("{}{}", Self::IMAGE_BASE, path));
        let backdrop = series
            .backdrop_path
            .map(|path| format!("{}{}", Self::IMAGE_BASE, path));
        (poster, backdrop)
    }
}

fn contains_japanese(value: &str) -> bool {
    value.chars().any(|character| {
        matches!(
            character,
            '\u{3040}'..='\u{30ff}' | '\u{3400}'..='\u{9fff}' | '\u{ff66}'..='\u{ff9d}'
        )
    })
}

fn select_anime(results: Vec<TmdbSeries>) -> Option<TmdbSeries> {
    results.into_iter().find(|series| {
        series.genre_ids.contains(&ANIMATION_GENRE_ID)
            && (series.poster_path.is_some() || series.backdrop_path.is_some())
    })
}

#[cfg(test)]
mod tests {
    use super::{contains_japanese, select_anime, TmdbSeries};

    #[test]
    fn selects_animated_series_instead_of_live_action() {
        let results = vec![
            TmdbSeries {
                poster_path: Some("/live-action.jpg".to_string()),
                backdrop_path: Some("/live-action-backdrop.jpg".to_string()),
                genre_ids: vec![18],
            },
            TmdbSeries {
                poster_path: Some("/anime.jpg".to_string()),
                backdrop_path: Some("/anime-backdrop.jpg".to_string()),
                genre_ids: vec![16],
            },
        ];

        assert_eq!(
            select_anime(results)
                .and_then(|series| series.poster_path)
                .as_deref(),
            Some("/anime.jpg")
        );
    }

    #[test]
    fn identifies_japanese_titles_for_english_retry() {
        assert!(contains_japanese("葬送のフリーレン"));
        assert!(!contains_japanese("Frieren: Beyond Journey's End"));
    }
}
