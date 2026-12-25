FROM mcr.microsoft.com/dotnet/sdk:11.0 AS publish
ARG TARGETARCH
WORKDIR /src
COPY src/SgfDevs.Web/SgfDevs.Web.csproj ./
RUN dotnet restore --arch $TARGETARCH
COPY src/SgfDevs.Web/ ./
RUN dotnet publish -c Release --no-restore --arch $TARGETARCH --self-contained false -o /app/publish \
    && mkdir -p \
        /app/publish/umbraco/Data \
        /app/publish/umbraco/Logs \
        /app/publish/umbraco/TEMP/MediaCache \
    && touch /app/publish/umbraco/Data/Umbraco.sqlite.db

FROM mcr.microsoft.com/dotnet/aspnet:11.0-resolute-chiseled-extra AS final
ENV ASPNETCORE_HTTP_PORTS=8080
WORKDIR /usr/src/main
COPY --from=publish --chown=$APP_UID:$APP_UID /app/publish .
EXPOSE 8080
ENTRYPOINT ["dotnet", "SgfDevs.Web.dll"]
